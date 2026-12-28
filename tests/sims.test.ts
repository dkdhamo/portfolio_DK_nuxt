import test from 'node:test'
import assert from 'node:assert/strict'
import { BulkSearch, Crowd, Lookup, WorkerPool, chooseTool } from '../shared/sims'
import { noDeeds, receipt, defaultStops, defaultWorld, validStops, validWorld } from '../shared/journey'
import { projectMeta } from '../shared/projectMeta'

test('a search above the limit is refused on the old path and split on the new one', () => {
  const bulk = new BulkSearch(4096, 2_000_000)
  assert.ok(bulk.refused); assert.equal(bulk.excess, 1); assert.ok(bulk.chunks > 2)
  bulk.start(); bulk.tick(1000); assert.ok(bulk.running); assert.ok(!bulk.done)
  bulk.tick(5000); assert.ok(bulk.done); assert.equal(bulk.progress, 1)
  bulk.set(4096); assert.ok(!bulk.refused, 'the limit itself still fits'); assert.equal(bulk.chunks, 1); assert.ok(!bulk.done)
  bulk.set(4097); assert.ok(bulk.refused)
  const steps = Array.from({ length: 101 }, (_, i) => BulkSearch.at(i, 2_000_000))
  assert.equal(steps[0], 1000); assert.equal(steps[100], 2_000_000)
  assert.ok(steps.every((n, i) => !i || n > steps[i - 1]!), 'the slider always moves up')
})
test('a bad event is tried three times and set aside while the others continue', () => {
  const pool = new WorkerPool(), run = (ms: number) => { for (let t = 0; t < ms; t += 50) pool.tick(50) }
  const before = pool.handled
  pool.sendBad(); assert.ok(pool.trying)
  run(1500); assert.equal(pool.workers.filter(w => w.bad).length, 1)
  run(5000); assert.equal(pool.aside, 1); assert.ok(!pool.trying)
  assert.ok(pool.handled - before >= 6, 'good events kept moving'); assert.ok(pool.queue <= 7)
})
test('people arrive, leave and never exceed the load test', () => {
  const crowd = new Crowd(2000, 4000)
  assert.equal(crowd.shown, 2000); crowd.set(9000); assert.equal(crowd.goal, 4000)
  crowd.tick(300); assert.ok(crowd.shown > 2000 && crowd.shown < 4000 && crowd.running)
  crowd.tick(9999); assert.equal(crowd.shown, 4000); crowd.set(0); crowd.finish(); assert.equal(crowd.shown, 0)
})
test('three workers keep up, a stopped worker causes a backlog, and recovery drains it', () => {
  const pool = new WorkerPool()
  const run = (seconds: number) => { for (let i = 0; i < seconds * 20; i++) pool.tick(50) }
  run(30); assert.ok(pool.queue <= 5, 'keeps up')
  pool.toggle(0); pool.toggle(1); const held = pool.workers[0]!.progress
  run(20); assert.ok(pool.queue >= 12, 'backlog'); assert.ok(pool.queue <= WorkerPool.capacity)
  assert.equal(pool.workers[0]!.progress, held, 'a stopped worker keeps its place')
  const peak = pool.queue; pool.resumeAll(); run(60); assert.ok(pool.queue < peak)
})
test('a lookup reaches one tool and returns', () => {
  const lookup = new Lookup(); lookup.ask('documents')
  const steps = new Set<number>(); while (lookup.running) { steps.add(lookup.step); lookup.tick(100) }
  assert.deepEqual([...steps], [0, 1, 2, 3]); assert.equal(lookup.step, 4)
  // The first question shows the way. The next one does not make a visitor wait as long.
  const time = () => { let ms = 0; lookup.ask('documents'); while (lookup.running) { lookup.tick(10); ms += 10 } return ms }
  assert.ok(time() < 1300); lookup.asked = 0; assert.ok(time() > 2400)
  assert.equal(chooseTool('Did build 42 pass?'), 'builds')
  assert.equal(chooseTool('How do I undo a release?'), 'documents')
  assert.equal(chooseTool('Why did a test fail?'), 'documents')
  assert.equal(chooseTool('Why did the load test fail?'), 'signals')
})
test('journey settings reject impossible values', () => {
  assert.ok(validStops(defaultStops)); assert.ok(validWorld(defaultWorld))
  assert.ok(!validWorld({ ...defaultWorld, limit: 3_000_000 }))
  assert.ok(!validWorld({ ...defaultWorld, tested: 1500 }))
  assert.ok(!validStops({ ...defaultStops, search: { ...defaultStops.search, title: '' } }))
  assert.ok(validStops({ ...defaultStops, search: { ...defaultStops.search, title: '' } }, true))
})
test('saved project details override the bundled ones and unknown models fall back', () => {
  assert.equal(projectMeta('azure-devops-mcp-server', 'x').model, 'toolhub')
  assert.equal(projectMeta('new', 'Web App').category, 'Web App')
  assert.equal(projectMeta('new', 'Web App', { category: 'Tools', model: 'nope' as never }).model, 'stack')
})

test('the receipt lists only what the visitor did', () => {
  assert.deepEqual(receipt(noDeeds()), [])
  const lines = receipt({ ...noDeeds(), question: 'Are you free?', answeredBy: 'No document matched', values: 2_000_000, split: true, stopped: 1, people: 4000 })
  assert.deepEqual(lines.map(line => line.did), ['Asked “Are you free?”', 'Searched 2,000,000 values', 'Stopped 1 worker', 'Filled the hall with 4,000 people'])
  assert.equal(lines[1]!.result, 'Split into chunks that fit')
  assert.equal(receipt({ ...noDeeds(), followed: ['a'] })[0]!.did, 'Followed a request through 1 project')
  assert.equal(receipt({ ...noDeeds(), stopped: 3 })[0]!.result, 'The queue waited')
  assert.equal(receipt({ ...noDeeds(), values: 1000 })[0]!.result, 'Fitted in one search')
})
