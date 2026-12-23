import test from 'node:test'
import assert from 'node:assert/strict'
import { moduleNames, walkthroughs, walkthrough } from '../shared/architecture'
import { modelNames, projectMeta } from '../shared/projectMeta'
import { defaultStops, validStops } from '../shared/journey'
import { modelTones, skies } from '../app/utils/skies'

test('only published walkthrough definitions are resolved', () => {
  for (const flow of Object.values(walkthroughs)) {
    assert.equal(new Set(flow.stages.map(step => step.label)).size, 3)
    for (const stage of flow.stages) { assert.ok(stage.detail.trim()); assert.ok(Object.hasOwn(moduleNames, stage.model)) }
  }
  assert.equal(walkthrough('constructor'), undefined)
  assert.equal(walkthrough('no-such-study'), undefined)
})

test('each project resolves to a model with its own colours, and saved choices win', () => {
  for (const model of Object.keys(modelNames) as (keyof typeof modelNames)[]) assert.ok(skies[modelTones[model]])
  assert.equal(new Set(Object.values(modelTones)).size, Object.keys(modelNames).length)
  assert.equal(projectMeta('azure-devops-mcp-server', 'Tool').model, 'toolhub')
  assert.deepEqual(projectMeta('new-project', 'Mobile'), { category: 'Mobile', context: 'Mobile', model: 'stack' })
  assert.deepEqual(projectMeta('new-project', 'Mobile', { category: 'Web', context: '', model: 'headset' }), { category: 'Web', context: 'Mobile', model: 'headset' })
})

test('every trace reaches all three modules and has a readable trade-off', () => {
  for (const flow of Object.values(walkthroughs)) {
    assert.equal(flow.trace[0]?.stage, 0)
    assert.deepEqual(new Set(flow.trace.map(step => step.stage)), new Set([0,1,2]))
    assert.ok(flow.trace.every(step => step.event.length > 0))
    assert.ok(flow.consideration.length > 50)
  }
  assert.deepEqual(walkthrough('azure-devops-mcp-server')?.trace.map(step => step.stage), [0,1,2,1,0])
})

test('every homepage stop names a case study that has its own model and walkthrough', () => {
  for (const stop of Object.values(defaultStops)) {
    assert.ok(walkthrough(stop.project), stop.project)
    assert.notEqual(projectMeta(stop.project, 'Other').model, 'stack')
  }
  assert.ok(!validStops({ ...defaultStops, search: { ...defaultStops.search, project: '../admin' } }))
  assert.ok(validStops({ ...defaultStops, search: { ...defaultStops.search, project: '' } }))
})
