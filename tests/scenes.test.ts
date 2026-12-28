import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { projectScenes, stepAt, validScenes } from '../shared/scenes'
import { defaultHome, upgradeHome, validHome } from '../shared/home'
import { defaultStops, defaultWorld, drawnSteps, outdatedStills } from '../shared/journey'
import { visible } from '../shared/layout'
import { asDrawn, walkthroughs } from '../shared/architecture'
import { careerSteps } from '../shared/career'

const projects = ['a', 'online-exam-platform', 'b']
const all = ['search', 'workers', 'tests', 'ai']

test('without choices every project has a scene, and only the ones no stop shows are visible', () => {
  assert.deepEqual(projectScenes([], projects, defaultStops, all), [
    { project: 'a', shown: true }, { project: 'online-exam-platform', shown: false }, { project: 'b', shown: true }])
  assert.equal(projectScenes([], projects, defaultStops, ['search'])[1]!.shown, true, 'hiding the exam stop brings its scene back')
})
test('saved choices win, new projects follow and unpublished ones are left out', () => {
  const saved = [{ project: 'b', shown: false }, { project: 'gone', shown: true }, { project: 'online-exam-platform', shown: true }]
  assert.deepEqual(projectScenes(saved, projects, defaultStops, all), [
    { project: 'b', shown: false }, { project: 'online-exam-platform', shown: true }, { project: 'a', shown: true }])
})
test('scene choices are validated and survive an upgrade', () => {
  const ok = [{ project: 'a', shown: true }]
  assert.ok(validScenes(ok) && validScenes([]))
  for (const bad of [null, {}, [null], [{ project: 'a' }], [{ project: '../x', shown: true }], [{ project: 'a', shown: 1 }], [...ok, ...ok], [{ ...ok[0], extra: 1 }]]) assert.equal(validScenes(bad), false, JSON.stringify(bad))
  assert.equal(validHome({ ...defaultHome(), scenes: [{ project: 'A B', shown: true }] }), false)
  assert.deepEqual(upgradeHome({ ...defaultHome(), scenes: ok }).scenes, ok)
  const old = structuredClone(defaultHome()) as any
  delete old.scenes; old.layout.blocks.homepage.order = old.layout.blocks.homepage.order.filter((key: string) => key !== 'scenes')
  const home = upgradeHome(old), order = visible(home.layout, 'homepage')
  assert.ok(validHome(home)); assert.equal(order[order.indexOf('projects') + 1], 'scenes')
})
test('picking a part goes to its next step, then back to its first', () => {
  const trace = [0, 1, 2, 1, 0].map(stage => ({ stage }))
  assert.equal(stepAt(trace, 0, 1), 1); assert.equal(stepAt(trace, 1, 1), 3); assert.equal(stepAt(trace, 3, 1), 1)
})
test('a still picture never shows a number, employer or part that the admin has changed', () => {
  const career = careerSteps([
    { type: 'work', company: 'TransPerfect, Chennai', year: 'May 2025 – Present' }, { type: 'work', company: 'Codingmart Technologies, Coimbatore', year: '' },
    { type: 'education', company: 'Sri Krishna College of Technology, Coimbatore', year: '' },
  ])
  assert.deepEqual(career, drawnSteps); assert.deepEqual(outdatedStills(defaultWorld, career), [])
  assert.deepEqual(outdatedStills({ ...defaultWorld, tested: 5000, enabled: false }, career), [], 'these two are not in a picture')
  assert.deepEqual(outdatedStills({ ...defaultWorld, limit: 2048 }, career), ['search']); assert.deepEqual(outdatedStills({ ...defaultWorld, values: 9_000_000 }, career), ['search'])
  assert.deepEqual(outdatedStills({ ...defaultWorld, people: 3000 }, ['Next employer', ...career]), ['tests', 'background']); assert.deepEqual(outdatedStills(defaultWorld, []), ['background'])
  for (const name of ['search', 'tests', 'background']) for (const end of ['-plain', '-plain-phone']) assert.ok(existsSync(`public/img/stills/${name}${end}.webp`), name + end)
  const slug = 'rag-knowledge-assistant', flow = structuredClone(walkthroughs[slug]!)
  assert.ok(asDrawn(slug, flow)); assert.ok(!asDrawn(slug)); assert.ok(!asDrawn('new-project', flow))
  flow.stages[1].detail = 'Another text'; assert.ok(asDrawn(slug, flow))
  flow.stages[1].label = 'Another part'; assert.ok(!asDrawn(slug, flow))
})
test('every built-in project scene has its still picture', () => {
  for (const slug of Object.keys(walkthroughs)) for (const end of ['', '-phone']) assert.ok(existsSync(`public/img/stills/project-${slug}${end}.webp`), slug + end)
})
