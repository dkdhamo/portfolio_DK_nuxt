import test from 'node:test'
import assert from 'node:assert/strict'
import { Race, WorkerPool, TestWall, Lookup, chooseTool, shuffled } from '../shared/sims'
import { defaultStops, defaultWorld, validStops, validWorld } from '../shared/journey'
import { projectMeta } from '../shared/projectMeta'

test('the race replays the two recorded times, at real speed or slowed down', () => {
  const race = new Race(850, 200)
  race.start(); race.tick(200)
  assert.equal(race.afterTime, 200); assert.equal(race.beforeTime, 200); assert.ok(race.running)
  race.tick(700)
  assert.equal(race.beforeTime, 850); assert.equal(race.afterTime, 200); assert.ok(race.done)
  race.start(5); race.tick(1000)
  assert.equal(race.elapsed, 200)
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
test('the wall covers the exact share of tiles and replays the same bugs', () => {
  const wall = new TestWall(40, 85)
  const count = () => Array.from({ length: 100 }, (_, i) => wall.covered(i)).filter(Boolean).length
  assert.equal(count(), 40)
  wall.fire(); const tiles = wall.shots.map(s => s.tile); wall.finish()
  wall.setCoverage(85); assert.equal(count(), 85)
  wall.fire(); assert.deepEqual(wall.shots.map(s => s.tile), tiles); wall.finish()
  assert.ok(wall.results[85]! > wall.results[40]!)
  assert.deepEqual([...shuffled(100)].sort((a, b) => a - b), Array.from({ length: 100 }, (_, i) => i))
})
test('a lookup reaches one tool and returns', () => {
  const lookup = new Lookup(); lookup.ask('documents')
  const steps = new Set<number>(); while (lookup.running) { steps.add(lookup.step); lookup.tick(100) }
  assert.deepEqual([...steps], [0, 1, 2, 3]); assert.equal(lookup.step, 4)
  assert.equal(chooseTool('Did build 42 pass?'), 'builds')
  assert.equal(chooseTool('How do I undo a release?'), 'documents')
  assert.equal(chooseTool('Why did a test fail?'), 'documents')
})
test('journey settings reject impossible values', () => {
  assert.ok(validStops(defaultStops)); assert.ok(validWorld(defaultWorld))
  assert.ok(!validWorld({ ...defaultWorld, searchAfter: 900 }))
  assert.ok(!validWorld({ ...defaultWorld, coverageAfter: 101 }))
  assert.ok(!validStops({ ...defaultStops, search: { ...defaultStops.search, title: '' } }))
  assert.ok(validStops({ ...defaultStops, search: { ...defaultStops.search, title: '' } }, true))
})
test('saved project details override the bundled ones and unknown models fall back', () => {
  assert.equal(projectMeta('azure-devops-mcp-server', 'x').model, 'toolhub')
  assert.equal(projectMeta('new', 'Web App').category, 'Web App')
  assert.equal(projectMeta('new', 'Web App', { category: 'Tools', model: 'nope' as never }).model, 'stack')
})
