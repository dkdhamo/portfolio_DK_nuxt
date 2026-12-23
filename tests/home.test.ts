import test from 'node:test'
import assert from 'node:assert/strict'
import { defaultHome, upgradeHome, validHome } from '../shared/home'
const defaults = defaultHome()
import { allowedAdmin, validWrite } from '../server/database/admin-policy'

test('invalid homepage content is rejected', () => {
  assert.ok(validHome(defaults))
  for (const change of [{ technologies: [''] }, { passages: [] }, { stops: null }, { world: { enabled: true } }, { layout: undefined }, { extra: true }]) {
    assert.equal(validHome({ ...defaults, ...change }), false)
  }
  const data = structuredClone(defaults)
  data.stories[0]!.to = '//example.invalid'
  assert.equal(validHome(data), false)
})

test('revisions from the previous homepage upgrade without losing edits', () => {
  const old = { ...structuredClone(defaults), sections: ['Background', 'Impact', 'Applied AI'], hidden: ['Impact'], impact: [], technologies: ['Edited'], layout: undefined, stops: undefined, world: undefined }
  const home = upgradeHome(old)
  assert.ok(validHome(home))
  assert.deepEqual(home.technologies, ['Edited'])
  assert.equal(home.layout.blocks.homepage.order[1], 'projects')
  assert.ok(home.layout.blocks.homepage.hidden.includes('search'))
  assert.equal('impact' in home, false)
  assert.ok(validHome(upgradeHome(undefined)))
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
