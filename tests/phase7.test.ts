import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createClient } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'
import { contactLimits, parseContact } from '../shared/contact'
import { bundledResume, resumeUrl } from '../shared/resume'
import { assertEmptyContent, localSeedUrl } from '../server/database/seed-guards'
import { contactNotification, createContactLimiter } from '../server/utils/contact'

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

test('notification leaves markup as plain text', () => {
  const message = 'Check the <b>sample</b> here.'
  const input = parseContact({ ...valid, message })
  assert.ok(input)
  const mail = contactNotification(input, 'test@example.invalid')
  assert.ok(mail.text.endsWith(message))
  assert.equal('html' in mail, false)
  assert.equal(mail.replyTo, 'test@example.invalid')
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
  assert.equal(resumeUrl('/assets/resume/DK_resume.pdf'), '/assets/resume/DK_resume.pdf')
  for (const bad of [null, 123, '  ', '/assets/resume/DK_resume_new_temp.pdf', '//example.invalid', 'invalid']) {
    assert.equal(resumeUrl(bad), bundledResume)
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
