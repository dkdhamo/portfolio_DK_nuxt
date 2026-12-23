import assert from 'node:assert/strict'
import { after, before } from 'node:test'
import { chromium } from 'playwright-core'

export const base = new URL(process.env.PORTFOLIO_URL || 'http://127.0.0.1:3011')
assert.ok(base.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(base.hostname))
let browser
before(async () => {
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  })
})
after(async () => browser?.close())

export async function visit(t, path, width, { disableGL, world, ...options } = {}) {
  const page = await browser.newPage({ viewport: { width, height: 860 }, ...options })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', event => {
    if (/hydration.*mismatch/i.test(event.text())) errors.push(event.text())
  })
  t.after(async () => {
    await page.close()
    assert.deepEqual(errors, [])
  })
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.origin !== base.origin) return route.abort()
    if (/^\/(?:_vercel\/|api\/track)/.test(url.pathname)) return route.fulfill({ status: 204 })
    return route.continue()
  })
  if (world) await page.addInitScript(value => localStorage.setItem('dk-3d', value), world)
  if (disableGL) {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        return type.includes('webgl') ? null : original.call(this, type, ...args)
      }
    })
  }
  const response = await page.goto(new URL(path, base).href)
  assert.equal(response.status(), 200)
  await page.evaluate(() => document.fonts.ready)
  return page
}

export async function checkWidth(page) {
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
}
