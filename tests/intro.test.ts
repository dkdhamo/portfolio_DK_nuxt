import test from 'node:test'
import assert from 'node:assert/strict'
import { defaultRole, defaultFocus, homepageIntro, validIntroPatch } from '../shared/intro'

test('legacy titles and empty focus retain the approved fallback', () => {
  assert.deepEqual(homepageIntro({ title: 'A, B', focus: ' ' }), { role: defaultRole, tagline: defaultFocus })
})

test('editor and homepage use the same role and focus text', () => {
  assert.deepEqual(homepageIntro({ title: ' Engineer ', focus: ' Search ' }), { role: 'Engineer', tagline: 'Search' })
})

test('validate only edited intro fields', () => {
  for (const value of [{}, { focus: '' }, { title: 'A'.repeat(100), focus: 'B'.repeat(180) }]) assert.ok(validIntroPatch(value))
  for (const value of [null, [], { title: ' ' }, { title: 2 }, { focus: [] }, { title: 'A'.repeat(101) }, { focus: 'B'.repeat(181) }]) assert.equal(validIntroPatch(value), false)
})
