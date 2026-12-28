import { createHash } from 'node:crypto'
import { dayAt } from '../../shared/time'

/**
 * Minimal User-Agent parsing.
 *
 * Deliberately not a dependency — this only needs to answer "which browser,
 * which OS, phone or desktop" for a dashboard, not to be exhaustive. Order
 * matters: Edge/Opera/Brave all carry "Chrome" in their UA, and iPadOS
 * reports itself as Macintosh, so the more specific tests run first.
 * No Mac has a touch screen, so a "Mac" with several touch points is an iPad.
 */
export function parseUserAgent(ua: string, touchPoints: unknown = 0) {
  const s = ua || ''
  const touchMac = /Macintosh/.test(s) && Number(touchPoints) > 1

  let browser = 'Unknown'
  let browserVersion = ''
  const browserTests: [string, RegExp][] = [
    // Apps open links in a window of their own. It looks like Chrome on Android and has no browser name on an iPhone.
    ['LinkedIn app', /LinkedInApp/],
    ['Instagram app', /Instagram/],
    ['Facebook app', /FBA[NV]\//],
    ['Telegram app', /Telegram/],
    ['Google app', /GSA\//],
    ['App without a name', /; wv\)/],
    ['Edge', /Edg(?:e|A|iOS)?\/([\d.]+)/],
    ['Opera', /(?:OPR|Opera)\/([\d.]+)/],
    ['Samsung Internet', /SamsungBrowser\/([\d.]+)/],
    ['Firefox', /(?:Firefox|FxiOS)\/([\d.]+)/],
    // Chrome on iOS is CriOS; real Safari has Version/x before Safari/x
    ['Chrome', /(?:Chrome|CriOS)\/([\d.]+)/],
    ['Safari', /Version\/([\d.]+).*Safari/],
    ['App without a name', /(?:iPhone|iPad|iPod).*AppleWebKit/],
  ]
  for (const [name, re] of browserTests) {
    const m = s.match(re)
    if (m) {
      browser = name
      browserVersion = (m[1] || '').split('.')[0] || ''
      break
    }
  }

  let os = 'Unknown'
  if (/Windows NT 10/.test(s)) os = 'Windows'
  else if (/Windows/.test(s)) os = 'Windows'
  else if (/Android/.test(s)) os = 'Android'
  else if (/iPhone|iPod/.test(s)) os = 'iOS'
  else if (/iPad/.test(s) || touchMac) os = 'iPadOS'
  else if (/Mac OS X/.test(s)) os = 'macOS'
  else if (/CrOS/.test(s)) os = 'ChromeOS'
  else if (/Linux/.test(s)) os = 'Linux'

  let deviceType: 'mobile' | 'tablet' | 'desktop' = 'desktop'
  if (touchMac || /iPad|Tablet|PlayBook|Silk/.test(s) || (/Android/.test(s) && !/Mobile/.test(s))) {
    deviceType = 'tablet'
  } else if (/Mobi|iPhone|iPod|Android.*Mobile|Windows Phone/.test(s)) {
    deviceType = 'mobile'
  }

  return { browser, browserVersion, os, deviceType }
}

/**
 * Crawlers and uptime checks would otherwise dominate the numbers for a
 * small site — a portfolio gets more bot traffic than human traffic.
 *
 * Every browser starts with "Mozilla/5.0". A program that fetches a link
 * preview for a chat starts with its own name. The names of chat apps are not
 * in the list, because people open links inside those apps. Cubot is a phone.
 */
const BOT_RE = /(?<!cu)bot|crawl|spider|compatible;|https?:|facebookexternalhit|preview|headless|lighthouse|screenshot|gtmetrix|ptst\/|monitor|uptime/i

export function isBot(ua: string): boolean {
  return !ua.startsWith('Mozilla/5.0') || BOT_RE.test(ua)
}

/**
 * A per-day, per-visitor identifier that cannot be reversed into an IP and
 * cannot be linked across days.
 *
 * The date in India is part of the input, like the days in the admin, so the same person browsing tomorrow
 * hashes to something completely different. That is the point: it supports
 * "how many unique people today" without building a profile of anyone.
 */
export function dailyVisitorHash(ip: string, ua: string, salt: string, when = new Date()): string {
  const day = dayAt(when)
  return createHash('sha256')
    .update(`${day}|${ip}|${ua}|${salt}`)
    .digest('hex')
    .slice(0, 32)
}

/** Host only — the full referrer URL is kept separately for detail views. */
export function safeHost(url: string): string {
  if (!url) return ''
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}

/** Defensive cap so a malformed or hostile payload can't bloat a row. */
export function clampStr(v: unknown, max: number): string {
  if (typeof v !== 'string') return ''
  return v.slice(0, max)
}

export function clampInt(v: unknown, min: number, max: number): number | null {
  const n = typeof v === 'number' ? v : parseInt(String(v), 10)
  if (!Number.isFinite(n)) return null
  return Math.min(Math.max(Math.round(n), min), max)
}

export function clampFloat(v: unknown, min: number, max: number): number | null {
  const n = typeof v === 'number' ? v : parseFloat(String(v))
  if (!Number.isFinite(n)) return null
  return Math.min(Math.max(n, min), max)
}
