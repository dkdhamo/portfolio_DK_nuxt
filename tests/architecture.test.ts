import test from 'node:test'
import assert from 'node:assert/strict'
import { walkthroughs, walkthrough } from '../shared/architecture'
import { camera } from '../app/utils/scene'

test('only published walkthrough definitions are resolved', () => {
  for (const flow of Object.values(walkthroughs)) {
    assert.equal(new Set(flow.stages.map(step => step.label)).size, 3)
    for (const stage of flow.stages) assert.ok(stage.detail.trim())
  }
  assert.equal(walkthrough('constructor'), undefined)
  assert.equal(walkthrough('no-such-study'), undefined)
})

test('orthographic camera preserves 3D distances and keeps all modules selectable', () => {
  for (const yaw of [-.63,0,.63]) for (const pitch of [.26,.48,.61]) {
    const project = camera(yaw,pitch)
    const [x, y, z] = project(204,0,0)
    assert.ok(Math.abs(Math.hypot(x-350,y-198,z)-204) < .001)
    const [left, top] = project(-204,40,0)
    assert.ok(left > 70 && top > 60)
    assert.ok(x < 630 && y < 280)
    assert.ok(x-left > 310)
  }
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
