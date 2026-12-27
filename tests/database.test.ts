import test from 'node:test'
import assert from 'node:assert/strict'

test('a closed database refuses queries before they reach its module', async () => {
  Object.assign(globalThis, { useRuntimeConfig: () => ({ tursoUrl: ':memory:' }) })
  const { useDb, closeDb } = await import('../server/database/client')
  closeDb() // Nothing is open yet.
  assert.equal((await useDb().run('SELECT 1')).rows.length, 1)
  closeDb()
  closeDb()
  await assert.rejects(async () => useDb().run('SELECT 1'), error => /closed/i.test(String((error as Error).cause ?? error)))
})
