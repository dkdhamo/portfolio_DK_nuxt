import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { createServer } from 'node:net'
import { test } from 'node:test'

// This test starts the built site by itself, with a database that takes no calls.
const built = '.output/server/index.mjs'

test('a database that fails never leaves an incomplete page, a wrong colour or a lost word behind', { skip: !existsSync(built) && 'no build for Node' }, async t => {
  const probe = createServer().listen(0, '127.0.0.1')
  await once(probe, 'listening')
  const { port } = probe.address(), site = 'http://127.0.0.1:' + port
  await new Promise(done => probe.close(done))
  const server = spawn(process.execPath, [built], { env: { ...process.env, HOST: '127.0.0.1', PORT: String(port), NUXT_TURSO_URL: 'http://127.0.0.1:9', NUXT_TURSO_TOKEN: 'none', NUXT_RESEND_API_KEY: '' } })
  t.after(() => server.kill())
  let log = ''
  for (const stream of [server.stdout, server.stderr]) stream.on('data', text => { log += text })
  const get = (path, options) => fetch(site + path, { redirect: 'manual', headers: { accept: 'text/html' }, ...options })
  for (let i = 0; i < 100 && !await get('/favicon.svg').catch(() => null); i++) await new Promise(done => setTimeout(done, 100))

  // Vercel keeps the page from before when the answer is an error. With "200" it would keep the incomplete one.
  for (const page of ['/', '/about', '/portfolio', '/portfolio/azure-devops-mcp-server', '/contact']) {
    const answer = await get(page), text = await answer.text()
    assert.ok(answer.status >= 500, page + ' ' + answer.status)
    assert.match(text, /The server could not answer/)
    assert.match(text, new RegExp(`href="${page}"[^>]*>Try again`))
    assert.ok((await get((page === '/' ? '' : page) + '/_payload.json')).status >= 500, page + ' data')
  }
  // The visitor still gets a resume and an icon, but no cache may keep these substitutes.
  const resume = await get('/resume')
  assert.equal(resume.status, 302)
  const pdf = await get(resume.headers.get('location'))
  assert.equal(pdf.headers.get('content-type'), 'application/pdf')
  for (const answer of [resume, pdf, await get('/favicon.svg'), await get('/site.webmanifest')]) assert.match(answer.headers.get('cache-control'), /no-store/, answer.url)

  const message = { name: 'Private Person', email: 'private@example.invalid', message: 'These words belong to nobody else.' }
  const sent = await get('/api/contact', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(message) })
  assert.equal(sent.status, 503)
  assert.match(log, /Contact message not stored/)
  for (const word of Object.values(message)) assert.ok(!log.includes(word), 'the log repeats: ' + word)
})
