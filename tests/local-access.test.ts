import test from 'node:test'
import assert from 'node:assert/strict'
import { directLocalRequest } from '../server/database/local-access'
import { allowedAdmin } from '../server/database/admin-policy'

const socket = { localAddress: '127.0.0.1', remoteAddress: '127.0.0.1' }
const host = '127.0.0.1:3012'

test('local development accepts direct navigation and same-origin API requests', () => {
  assert.ok(directLocalRequest(socket, { host }))
  assert.ok(directLocalRequest(socket, { host, origin: 'http://' + host, 'sec-fetch-site': 'same-origin' }))
  assert.ok(directLocalRequest({ localAddress: '::1', remoteAddress: '::1' }, { host: '[::1]:3012' }))
})

test('local sessions do not authorize remote, forwarded or cross-origin traffic', () => {
  for (const headers of [
    { host: 'other.invalid' }, { host, forwarded: 'for=127.0.0.1' },
    { host, 'x-forwarded-for': '127.0.0.1' }, { host, 'x-forwarded-host': host },
    { host, origin: 'http://127.0.0.1:3011' }, { host, 'sec-fetch-site': 'cross-site' },
  ]) assert.ok(!directLocalRequest(socket, headers))
  assert.ok(!directLocalRequest({ ...socket, remoteAddress: '192.0.2.1' }, { host }))
  assert.ok(!directLocalRequest({ ...socket, localAddress: '192.0.2.1' }, { host }))
  assert.ok(!allowedAdmin('local-dev', 'owner', false))
})