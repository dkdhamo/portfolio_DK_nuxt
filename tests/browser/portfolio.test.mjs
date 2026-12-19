import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { chromium } from 'playwright-core'

const base = new URL(process.env.PORTFOLIO_URL || 'http://127.0.0.1:3011')
assert.ok(base.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(base.hostname))
let browser
before(async () => {
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  })
})
after(async () => browser?.close())

async function visit(t, path, width, { disableGL, ...options } = {}) {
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

async function checkWidth(page) {
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
}

test('keyboard search selects a source and declines unrelated questions', async t => {
  const page = await visit(t, '/#retrieval', 360, { reducedMotion: 'reduce' })
  const search = page.getByRole('searchbox')
  await search.fill('build status')
  await search.press('Enter')
  await page.locator('#step-1').waitFor()
  assert.match(await page.locator('#step-1').innerText(), /Build status/)
  await page.locator('.steps input').nth(1).press('ArrowRight')
  await page.locator('#step-2').waitFor()
  assert.match(await page.locator('#step-2').innerText(), /pipeline run summary/)
  await page.locator('.rank summary').click()
  assert.equal(await page.locator('.rank meter').count(), 3)
  await search.fill('weather')
  await search.press('Enter')
  await page.locator('#step-1').waitFor()
  assert.match(await page.locator('#step-1').innerText(), /No matching passage/)
  assert.equal(await page.locator('.rank meter').evaluateAll(nodes => nodes.every(n => n.value === 0)), true)
  await checkWidth(page)
})

test('3D controls and presets update the instrument', async t => {
  const page = await visit(t, '/#retrieval', 1440, { reducedMotion: 'reduce' })
  const canvas = page.locator('.modelLive canvas')
  await canvas.waitFor()
  await page.getByRole('button', { name: 'Test failures' }).click()
  assert.match(await page.locator('#step-1').innerText(), /Test failures/)
  const initial = await canvas.screenshot()
  await page.getByRole('button', { name: 'Rotate right' }).press('Enter')
  assert.ok(!initial.equals(await canvas.screenshot()), 'rotation should change rendered pixels')
  await page.locator('.explode').click()
  assert.equal(await page.locator('.explode').innerText(), 'Assemble')
  await page.getByRole('button', { name: 'Reset', exact: true }).click()
  assert.equal(await page.locator('.explode').innerText(), 'Expand')
  await checkWidth(page)
})

test('server-rendered links, metadata and sample work without scripts', async t => {
  const page = await visit(t, '/', 320, { javaScriptEnabled: false })
  assert.match(await page.locator('link[rel=canonical]').getAttribute('href'), /^https:\/\//)
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents()
  assert.ok(blocks.length)
  blocks.forEach(block => JSON.parse(block))
  assert.equal(await page.locator('#applied-ai article a').count(), 2)
  await page.locator('.steps label').last().click()
  await page.locator('#step-2').waitFor()
  assert.match(await page.locator('#step-2').innerText(), /stable version/)
  await checkWidth(page)
})

test('professional case study distinguishes build success from release', async t => {
  const page = await visit(t, '/portfolio', 768)
  await page.locator('.pf-card[href*="azure-devops-mcp-server"]').click()
  await page.locator('.lookup summary').last().click()
  assert.match(await page.locator('.lookup[open]').innerText(), /deployment/)
  await checkWidth(page)
})

test('search works locally without WebGL and clears a previous match', async t => {
  const page = await visit(t, '/#retrieval', 390, { disableGL: true })
  await page.locator('#retrieval').scrollIntoViewIfNeeded()
  await page.locator('#retrieval .tools').waitFor({ state: 'detached' })
  assert.ok(await page.locator('.stack svg').isVisible())
  const requests = []
  page.on('request', req => requests.push(req.url() + (req.postData() ?? '')))
  await page.getByRole('button', { name: 'Rollback' }).click()
  await page.locator('.steps label').last().click()
  assert.match(await page.locator('#step-2').innerText(), /stable version/)
  const search = page.getByRole('searchbox')
  await search.fill('unrelatedcanary')
  await search.press('Enter')
  await page.locator('.steps label').last().click()
  assert.match(await page.locator('#step-2').innerText(), /no passage/)
  assert.ok(!requests.some(request => request.includes('unrelatedcanary')))
  await checkWidth(page)
})

for (const width of [390, 820]) {
  test('bottom navigation and contact field states at ' + width, async t => {
    const page = await visit(t, '/', width, { hasTouch: true })
    const nav = page.getByRole('navigation', { name: 'Main navigation' })
    assert.equal(await nav.getByRole('link').count(), 4)
    assert.equal(await nav.evaluate(n => getComputedStyle(n).position), 'fixed')
    await nav.getByRole('link', { name: 'Contact' }).tap()
    await page.locator('.contactform').waitFor()
    await nav.locator('.current[href="/contact"]').waitFor()
    await page.getByRole('button', { name: 'Send Message' }).click()
    const name = page.locator('#contact-name')
    assert.equal(await name.getAttribute('aria-invalid'), 'true')
    assert.equal(await name.evaluate(n => document.activeElement === n), true)
    assert.equal(await nav.isVisible(), false)
    await name.fill('Test visitor')
    await page.locator('#contact-email').fill('visitor@example.invalid')
    await page.locator('#contact-message').fill('A local preview message for the contact form.')
    await page.route('**/api/contact', route => route.fulfill({ json: { success: true } }))
    await page.getByRole('button', { name: 'Send Message' }).tap()
    await page.locator('button.sent').waitFor()
    assert.equal(await name.inputValue(), '')
    await checkWidth(page)
  })
}

test('private revision history requires authentication', async t => {
  const page = await visit(t, '/', 1024)
  assert.equal(await page.evaluate(async () => (await fetch('/api/admin/home')).status), 401)
  assert.equal(await page.evaluate(async () => {
    const value = await (await fetch('/api/content/home')).json()
    return 'author' in value || 'revision' in value
  }), false)
})
