import assert from 'node:assert/strict'
import { after, before } from 'node:test'
import { chromium } from 'playwright-core'

export const base = new URL(process.env.PORTFOLIO_URL || 'http://127.0.0.1:3011')
assert.ok(base.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(base.hostname))
let browser
const launch = () => chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
before(async () => { browser = await launch() })
after(async () => browser?.close())

export async function visit(t, path, width, { disableGL, world, init, ...options } = {}) {
  const page = await browser.newPage({ viewport: { width, height: 860 }, ...options })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', event => {
    if (/hydration.*mismatch/i.test(event.text())) errors.push(event.text())
  })
  // Some commands have no time limit. When the page has died, they would wait for its answer forever.
  const giveUp = reason => { errors.push(reason); page.close().catch(() => {}) }
  page.on('crash', () => giveUp('the page crashed'))
  const limit = setTimeout(giveUp, 240_000, 'the test stood still')
  t.after(async () => {
    clearTimeout(limit)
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
  if (init) await page.addInitScript(init)
  if (disableGL) {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        return type.includes('webgl') ? null : original.call(this, type, ...args)
      }
    })
  }
  const address = new URL(path, base).href
  const response = await page.goto(address).catch(async error => {
    // This says which side stands still. The next test gets a new browser, because a stuck one opens no page any more.
    const answer = await fetch(address, { signal: AbortSignal.timeout(10_000) }).then(answer => answer.status, () => 'nothing')
    const stuck = browser
    browser = await launch()
    stuck.close().catch(() => {})
    throw new Error(`${error.message}\nWithout a browser the site answers: ${answer}`)
  })
  assert.equal(response.status(), 200)
  await page.evaluate(() => document.fonts.ready)
  return page
}

/** Use as `init`. Afterwards `take3D(true)` takes 3D away from the page, as a phone does in the background, and `take3D(false)` gives it back. */
export function canLose3D() {
  const original = HTMLCanvasElement.prototype.getContext, switches = new Set()
  HTMLCanvasElement.prototype.getContext = function (type, ...args) {
    const context = original.call(this, type, ...args)
    if (type.includes('webgl') && context && !context.isContextLost()) switches.add(context.getExtension('WEBGL_lose_context'))
    return context
  }
  window.take3D = away => { for (const one of switches) if (away) one.loseContext(); else one.restoreContext() }
}

/** `innerWidth` is no measure here: on a phone it grows together with a page that is too wide. */
export async function checkWidth(page, message) {
  const { width } = page.viewportSize(), wide = await page.evaluate(() => document.documentElement.scrollWidth)
  assert.ok(wide <= width, message ?? `the page is ${wide} px wide in a window of ${width} px`)
}
