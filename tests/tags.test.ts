import test from 'node:test'
import assert from 'node:assert/strict'
import { keepApart, type Tag } from '../app/world/tags'

const covered = (tags: Tag[]) => tags.flatMap((a, i) => tags.slice(i + 1).filter(b => (a.w + b.w) / 2 - Math.abs(a.x - b.x) > 1 && (a.h + b.h) / 2 - Math.abs(a.y - b.y) > 1))

test('name tags that cover each other move apart, and the main one stays', () => {
  const tags = [
    { x: 109, y: 45, w: 118, h: 25, fixed: true }, { x: 192, y: 57, w: 70, h: 20 }, { x: 246, y: 59, w: 46, h: 20 }, { x: 277, y: 77, w: 62, h: 20 },
  ]
  assert.ok(covered(tags).length)
  keepApart(tags, 390, 190)
  assert.deepEqual(covered(tags), [])
  assert.deepEqual([tags[0]!.x, tags[0]!.y], [109, 45])
  assert.ok(Math.hypot(tags[1]!.x - 192, tags[1]!.y - 57) < 25, 'a tag stays close to its part')
})
test('name tags stay inside the picture, and tags with enough room do not move', () => {
  const [left, top, free] = keepApart([{ x: -20, y: 90, w: 80, h: 20 }, { x: 200, y: 2, w: 90, h: 20 }, { x: 300, y: 120, w: 60, h: 20 }], 390, 190)
  assert.ok(left!.x >= 40 && top!.y >= 10)
  assert.deepEqual([free!.x, free!.y], [300, 120])
})
test('stacked tags all find a place, also at exactly the same point', () => {
  const tags = Array.from({ length: 5 }, () => ({ x: 180, y: 80, w: 90, h: 20 }))
  assert.deepEqual(covered(keepApart(tags, 360, 166)), [])
})
