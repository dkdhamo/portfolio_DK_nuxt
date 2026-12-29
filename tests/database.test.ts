import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import type { AddressInfo } from 'node:net'
import { ask } from '../server/database/client'

test('a closed database refuses queries before they reach its module', async () => {
  Object.assign(globalThis, { useRuntimeConfig: () => ({ tursoUrl: ':memory:' }) })
  const { useDb, closeDb } = await import('../server/database/client')
  closeDb() // Nothing is open yet.
  assert.equal((await useDb().run('SELECT 1')).rows.length, 1)
  closeDb()
  closeDb()
  await assert.rejects(async () => useDb().run('SELECT 1'), error => /closed/i.test(String((error as Error).cause ?? error)))
})

test('a question whose connection breaks is asked once more, and a silent database does not hold anyone', async t => {
  let answers: ((res: ServerResponse, req: IncomingMessage) => void)[] = [], asked: string[] = []
  const server = createServer((req, res) => {
    let body = ''
    req.on('data', part => { body += part }).on('end', () => { asked.push(body); answers.shift()!(res, req) })
  }).listen(0, '127.0.0.1')
  t.after(() => { server.closeAllConnections(); server.close() })
  await once(server, 'listening')
  const status = (code: number) => (res: ServerResponse) => { res.statusCode = code; res.end('answer ' + code) }, broken = (_res: ServerResponse, req: IncomingMessage) => { req.socket.destroy() }
  const question = (first: typeof answers, limit?: number) => {
    answers = first
    asked = []
    return ask(new Request(`http://127.0.0.1:${(server.address() as AddressInfo).port}/v2/pipeline`, { method: 'POST', body: 'SELECT 1' }), limit)
  }
  for (const first of [broken, status(502), status(503)]) {
    assert.equal(await (await question([first, status(200)])).text(), 'answer 200')
    assert.deepEqual(asked, ['SELECT 1', 'SELECT 1'])
  }
  // An answer is an answer, also when it says no.
  assert.equal((await question([status(400)])).status, 400)
  assert.equal(asked.length, 1)
  await assert.rejects(question([broken, broken]))
  assert.equal(asked.length, 2)
  await assert.rejects(question([() => {}], 100), { name: 'TimeoutError' })
  assert.equal(asked.length, 1)
})
