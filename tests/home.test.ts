import test from 'node:test'
import assert from 'node:assert/strict'
import { defaults, validHome } from '../shared/home'
import { allowedAdmin, validWrite } from '../server/database/admin-policy'

test('home sections can be reordered or hidden, and retain all required fields', () => {
  assert.ok(validHome(defaults))
  assert.ok(validHome({ ...defaults, sections: [...defaults.sections].reverse(), hidden: ['Impact'] }))
  for (const change of [{ sections: ['Impact','Impact','Background'] }, { hidden: ['X'] },
    { technologies: [''] }, { passages: [] }, { impact: null }, { extra: true }]) {
    assert.equal(validHome({ ...defaults, ...change }), false)
  }
  const data = structuredClone(defaults)
  data.stories[0]!.to = '//example.invalid'
  assert.equal(validHome(data), false)
})

test('owner is checked on each request and local access requires explicit context', () => {
  assert.ok(allowedAdmin('owner', 'owner', false))
  assert.ok(!allowedAdmin('old', 'owner', false))
  assert.ok(!allowedAdmin('local-dev', undefined, false))
  assert.ok(allowedAdmin('local-dev', undefined, true))
})

test('admin writes require the correct origin and JSON body format', () => {
  const check = (origin: string, site = 'same-origin', type = 'application/json') =>
    validWrite('PUT', 'dk.example', origin, site, type)
  assert.ok(check('https://dk.example'))
  assert.ok(!check('https://other.example'))
  assert.ok(!check('https://dk.example', 'cross-site'))
  assert.ok(!check('https://dk.example', 'same-origin', 'text/plain'))
  assert.ok(!check('null'))
  assert.ok(validWrite('DELETE', 'localhost:3011', 'http://localhost:3011'))
})

test('homepage sharing metadata accepts existing revisions and local assets only', () => {
  const seo = { title: 'DK', description: 'Portfolio', image: '/img/dk-share.png' }
  assert.ok(validHome({ ...defaults, seo }))
  for (const image of ['//external.test/c.png', '/image.svg', '/../outside.png']) {
    assert.ok(!validHome({ ...defaults, seo: { ...seo, image } }))
  }
})
