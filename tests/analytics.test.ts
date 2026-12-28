import test from 'node:test'
import assert from 'node:assert/strict'
import { dailyVisitorHash, isBot, parseUserAgent, safeHost } from '../server/utils/analytics'
import { sourceName } from '../shared/activity'
import { atHome, dayAt, startOfDay } from '../shared/time'

const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15'
test('an iPad that calls itself a Mac is counted as a tablet, a Mac stays a computer', () => {
  const kind = (ua: string, touch?: unknown) => { const { os, deviceType } = parseUserAgent(ua, touch); return `${os} ${deviceType}` }
  assert.equal(kind(mac, 5), 'iPadOS tablet')
  for (const touch of [0, null, undefined, 'x']) assert.equal(kind(mac, touch), 'macOS desktop')
  assert.equal(kind('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/159.0.0.0 Safari/537.36', 10), 'Windows desktop')
  assert.equal(kind('Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) Version/26.0 Mobile/15E148 Safari/604.1', 5), 'iOS mobile')
})

const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) '
const android = (phone: string, rest: string) => `Mozilla/5.0 (Linux; Android 15; ${phone}) AppleWebKit/537.36 (KHTML, like Gecko) ${rest}`
const people: [string, string][] = [
  [mac, 'Safari 26'],
  ['Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36', 'Chrome 159'],
  ['Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 Edg/159.0.0.0', 'Edge 159'],
  ['Mozilla/5.0 (X11; Linux x86_64; rv:142.0) Gecko/20100101 Firefox/142.0', 'Firefox 142'],
  [iphone + 'Version/18.6 Mobile/15E148 Safari/604.1', 'Safari 18'],
  [iphone + 'CriOS/159.0.0.0 Mobile/15E148 Safari/604.1', 'Chrome 159'],
  [iphone + 'Mobile/15E148 [LinkedInApp]/9.31.1', 'LinkedIn app '],
  [iphone + 'Mobile/22G86 Instagram 390.0.0.1 (iPhone16,2; iOS 18_6; en_IN)', 'Instagram app '],
  [iphone + 'Mobile/22G86 [FBAN/FBIOS;FBAV/520.0.0.1;FBDV/iPhone16,2]', 'Facebook app '],
  [iphone + 'GSA/380.0.1 Mobile/15E148 Safari/604.1', 'Google app '],
  [iphone + 'Mobile/15E148', 'App without a name '],
  [android('K', 'Chrome/159.0.0.0 Mobile Safari/537.36'), 'Chrome 159'],
  [android('K', 'SamsungBrowser/29.0 Chrome/136.0.0.0 Mobile Safari/537.36'), 'Samsung Internet 29'],
  [android('K', 'Chrome/159.0.0.0 Mobile Safari/537.36 Telegram-Android/12.1.0 (Samsung SM-S931B; Android 15; SDK 35; HIGH)'), 'Telegram app '],
  [android('SM-S931B Build/AP3A; wv', 'Version/4.0 Chrome/159.0.0.0 Mobile Safari/537.36 [LinkedInApp]/4.1.1100'), 'LinkedIn app '],
  [android('SM-S931B Build/AP3A; wv', 'Version/4.0 Chrome/159.0.0.0 Mobile Safari/537.36'), 'App without a name '],
  [android('CUBOT_X90 Build/AP3A', 'Chrome/159.0.0.0 Mobile Safari/537.36'), 'Chrome 159'],
]
test('people count in every browser and inside every app, with the name of the app', () => {
  for (const [ua, name] of people) {
    const { browser, browserVersion } = parseUserAgent(ua)
    assert.equal(`${browser} ${browserVersion}`, name, ua); assert.equal(isBot(ua), false, ua)
  }
})

test('search engines, link previews and checks do not count', () => {
  for (const ua of [
    '', 'WhatsApp/2.25.20.0 A', 'TelegramBot (like TwitterBot)', 'Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)', 'Slack-ImgProxy (+https://api.slack.com/robots)',
    'LinkedInBot/1.0 (compatible; Mozilla/5.0; Apache-HttpClient +http://www.linkedin.com)', 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)', 'curl/8.9.1', 'python-requests/2.32', 'node',
    'Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)', 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', 'Mozilla/5.0 (compatible; Embedly/0.2; +http://support.embed.ly/)',
    android('Nexus 5X Build/MMB29P', 'Chrome/159.0.0.0 Mobile Safari/537.36 (compatible; Google-InspectionTool/1.0;)'),
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/159.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 Chrome-Lighthouse',
  ]) assert.equal(isBot(ua), true, ua)
})

test('a site, its short links, its app and a tag have one name', () => {
  for (const [name, all] of Object.entries({
    LinkedIn: ['linkedin', 'LinkedIn', 'linkedin.com', 'in.linkedin.com', 'lnkd.in', safeHost('android-app://com.linkedin.android/'), 'LinkedIn app'],
    Google: ['google.com', 'google.co.in', 'google.de', safeHost('android-app://com.google.android.googlequicksearchbox/'), 'Google app'],
    Gmail: [safeHost('https://mail.google.com/'), safeHost('android-app://com.google.android.gm/')], WhatsApp: ['web.whatsapp.com', 'whatsapp'], X: ['t.co'], Instagram: ['l.instagram.com'],
    resume: ['resume'], 'naukri.com': ['naukri.com'], 'linkedin.example.org': ['linkedin.example.org'], constructor: ['constructor'], '': [''],
  })) for (const one of all) assert.equal(sourceName(one), name, one)
})

test('admin days and times follow India, not the server', () => {
  const night = new Date('2026-12-27T19:45:00Z') // 1:15 at night in India
  assert.equal(dayAt(night), '2026-12-28'); assert.match(atHome(night), /^28 Dec 2026, 1:15.am IST$/)
  assert.equal(startOfDay(night).toISOString(), '2026-12-27T18:30:00.000Z'); assert.equal(startOfDay(night, 6).toISOString(), '2026-12-21T18:30:00.000Z')
  const evening = new Date('2026-12-28T10:00:00Z')
  assert.equal(dailyVisitorHash('1', 'a', 's', night), dailyVisitorHash('1', 'a', 's', evening)); assert.notEqual(dailyVisitorHash('1', 'a', 's', night), dailyVisitorHash('1', 'a', 's', new Date('2026-12-27T10:00:00Z')))
})
