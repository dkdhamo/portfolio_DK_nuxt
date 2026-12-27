import test from 'node:test'
import assert from 'node:assert/strict'
import { dailyVisitorHash, parseUserAgent } from '../server/utils/analytics'
import { atHome, dayAt, startOfDay } from '../shared/time'

const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15'
test('an iPad that calls itself a Mac is counted as a tablet, a Mac stays a computer', () => {
  const kind = (ua: string, touch?: unknown) => { const { os, deviceType } = parseUserAgent(ua, touch); return `${os} ${deviceType}` }
  assert.equal(kind(mac, 5), 'iPadOS tablet')
  for (const touch of [0, null, undefined, 'x']) assert.equal(kind(mac, touch), 'macOS desktop')
  assert.equal(kind('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/159.0.0.0 Safari/537.36', 10), 'Windows desktop')
  assert.equal(kind('Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) Version/26.0 Mobile/15E148 Safari/604.1', 5), 'iOS mobile')
})

test('admin days and times follow India, not the server', () => {
  const night = new Date('2026-12-27T19:45:00Z') // 1:15 at night in India
  assert.equal(dayAt(night), '2026-12-28'); assert.match(atHome(night), /^28 Dec 2026, 1:15.am IST$/)
  assert.equal(startOfDay(night).toISOString(), '2026-12-27T18:30:00.000Z'); assert.equal(startOfDay(night, 6).toISOString(), '2026-12-21T18:30:00.000Z')
  const evening = new Date('2026-12-28T10:00:00Z')
  assert.equal(dailyVisitorHash('1', 'a', 's', night), dailyVisitorHash('1', 'a', 's', evening)); assert.notEqual(dailyVisitorHash('1', 'a', 's', night), dailyVisitorHash('1', 'a', 's', new Date('2026-12-27T10:00:00Z')))
})
