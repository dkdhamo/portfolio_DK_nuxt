import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createClient } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'
import { createApp, eventHandler, toNodeListener } from 'h3'
import { once } from 'node:events'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { contactLimits, looksAutomatic, parseContact } from '../shared/contact'
import { bundledResume, formerResumes, leadsBack, resumeUrl } from '../shared/resume'
import { assertEmptyContent, localSeedUrl } from '../server/database/seed-guards'
import { contactNotification, createContactLimiter, deliver, isPlainForm, readContactBody, readPlainForm, refusalPage } from '../server/utils/contact'

const valid = { name: ' DK ', email: ' test@example.invalid ', message: ' Hello from a test. ' }

test('contact validation normalizes text and accepts an omitted subject', () => {
  assert.deepEqual(parseContact(valid), {
    name: 'DK', email: 'test@example.invalid', subject: '', message: 'Hello from a test.',
  })
  for (const bad of [null, [], 'test', 1, { email: 'x' }]) assert.equal(parseContact(bad), null)
  for (const field of Object.keys(contactLimits) as (keyof typeof contactLimits)[]) {
    for (const value of [1, null, {}, [], 'a'.repeat(contactLimits[field] + 1)]) {
      assert.equal(parseContact({ ...valid, [field]: value }), null)
    }
  }
  for (const bad of [
    { name: '  ' }, { message: 'short' }, { subject: 'one\ntwo' },
    { email: 'a@localhost' }, { email: 'a@foo..test' }, { email: 'a..b@example.invalid' },
  ]) assert.equal(parseContact({ ...valid, ...bad }), null)
})

test('a filled hidden field marks a message as automatic, and people never fill it', () => {
  for (const body of [valid, { ...valid, website: '' }, { ...valid, website: '  ' }, null]) assert.equal(looksAutomatic(body), false)
  for (const website of ['https://example.invalid', 1, {}, null]) assert.equal(looksAutomatic({ ...valid, website }), true)
  // The field itself is never stored.
  assert.equal('website' in parseContact({ ...valid, website: 'x' })!, false)
})

test('notification leaves markup as plain text', () => {
  const message = 'Check the <b>sample</b> here.'
  const input = parseContact({ ...valid, message })
  assert.ok(input)
  const mail = contactNotification(input, 'test@example.invalid')
  assert.ok(mail.text.endsWith(message))
  assert.equal('html' in mail, false)
  assert.equal(mail.replyTo, 'test@example.invalid')
})

test('a message arrives when the database or the email works, and the log repeats nothing', async t => {
  const input = parseContact(valid)!, log = t.mock.method(console, 'error', () => {})
  const works = async () => {}, fails = async () => { throw Object.assign(new Error('Failed query, params: ' + JSON.stringify(input)), { cause: new TypeError('fetch failed') }) }
  for (const [store, mailed, told] of [[works, true, true], [works, false, true], [fails, true, false]] as const) {
    let stored: boolean | undefined
    await deliver(store, async yes => { stored = yes; return mailed })
    assert.equal(stored, told)
  }
  await assert.rejects(deliver(fails, async () => false), { statusCode: 503 })
  assert.deepEqual(log.mock.calls.map(call => call.arguments), Array(2).fill(['Contact message not stored:', 'TypeError: fetch failed']))
  assert.match(contactNotification(input, 'test@example.invalid', false).text, /only copy\.$/)
})

test('limit is per address and expires after ten minutes', () => {
  const limit = createContactLimiter()
  for (let i = 0; i < 5; i++) assert.equal(limit('first', i), 0)
  assert.equal(limit('first', 1000), 599)
  assert.equal(limit('second', 1001), 0)
  assert.equal(limit('first', 600_000), 0)
})

test('configured CV and safe fallback', () => {
  assert.equal(resumeUrl(' https://example.invalid/cv '), 'https://example.invalid/cv')
  assert.equal(resumeUrl('/api/files/4.pdf'), '/api/files/4.pdf')
  // The site redirects the former names, so a saved one must never lead back to itself.
  for (const bad of [null, 123, '  ', ...formerResumes, '//example.invalid', 'invalid', 'https://', 'https://two words.invalid']) {
    assert.equal(resumeUrl(bad), bundledResume)
  }
  for (const circle of ['/resume', '/cv/', '/resume.pdf', '/resume?from=mail', 'https://www.dkthecoder.online/resume', 'http://dkthecoder.online/cv', 'https://some-name.vercel.app/resume',
    'https://www.dkthecoder.online/assets/resume/DK_resume_fullstack.pdf', ...formerResumes]) {
    assert.ok(leadsBack(circle), circle)
    assert.equal(resumeUrl(circle), bundledResume)
  }
  // Real files, and pages with the same name on another site, stay as they are.
  for (const fine of [bundledResume, '/api/files/4.pdf', '/resume-2027.pdf', 'https://example.invalid/resume', 'https://www.dkthecoder.online.invalid/resume', 'https://www.dkthecoder.online/api/files/4.pdf']) {
    assert.ok(!leadsBack(fine), fine)
    assert.equal(resumeUrl(fine), fine)
  }
})

test('sample initialization is local only and refuses existing content', async () => {
  assert.throws(() => localSeedUrl([]))
  assert.throws(() => localSeedUrl(['--local', 'other']))
  assert.equal(localSeedUrl(['--local']), 'file:.data/local.db')
  const client = createClient({ url: ':memory:' })
  try {
    const db = drizzle(client)
    const tables = ['personal_info', 'highlights', 'skills', 'experience', 'projects']
    for (const table of tables) await client.execute('CREATE TABLE ' + table + ' (id INTEGER PRIMARY KEY)')
    await assertEmptyContent(db)
    await client.execute('INSERT INTO projects (id) VALUES (42)')
    await assert.rejects(assertEmptyContent(db), /Existing content/)
    assert.equal((await client.execute('SELECT id FROM projects')).rows[0]?.id, 42)
  } finally {
    client.close()
  }
})

test('a form that the browser sends before the page is ready is read, but never from another site', async t => {
  const app = createApp().use('/api/contact', eventHandler(event => isPlainForm(event) ? readPlainForm(event) : readContactBody(event)))
  const server = createServer(toNodeListener(app)).listen(0, '127.0.0.1')
  t.after(() => server.close())
  await once(server, 'listening')
  const own = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  const send = (headers: Record<string, string>, body = 'name=Test+Person&email=test%40example.invalid&subject=&message=Hello+%26+thanks+%F0%9F%99%82') =>
    fetch(own + '/api/contact', { method: 'POST', body, headers: { 'content-type': 'application/x-www-form-urlencoded', ...headers } })

  const good = await send({ origin: own, 'sec-fetch-site': 'same-origin' })
  assert.deepEqual(await good.json(), { name: 'Test Person', email: 'test@example.invalid', subject: '', message: 'Hello & thanks 🙂' })
  for (const headers of [{}, { origin: 'https://other.example' }, { origin: 'null' }, { origin: own, 'sec-fetch-site': 'cross-site' }]) assert.equal((await send(headers as Record<string, string>)).status, 403)
  assert.equal((await send({ origin: own }, 'message=' + 'a'.repeat(33_000))).status, 413)
  // Everything that is not such a form still has to be JSON, which another site cannot send without asking first.
  for (const type of ['text/plain', 'multipart/form-data', 'application/x-www-form-urlencodedx']) assert.equal((await send({ origin: own, 'content-type': type })).status, 415)
})

test('a refused form explains the reason and repeats nothing', () => {
  assert.match(refusalPage(429), /too many messages/i); assert.match(refusalPage(400), /at least 10 characters/); assert.match(refusalPage(500), /Something went wrong/)
  for (const status of [400, 403, 429, 500]) { assert.match(refusalPage(status), /href="\/contact"/); assert.doesNotMatch(refusalPage(status), /<script/) }
})
