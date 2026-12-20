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

test('five project scenes rotate, explain each step and fit a phone', async t => {
  const page = await visit(t, '/portfolio', 360, { reducedMotion: 'reduce', hasTouch: true })
  const links = await page.locator('.pf-card').evaluateAll(nodes => nodes.map(link => link.href))
  assert.ok(links.length >= 5)
  let tested = 0
  for (const link of links) {
    await page.goto(link)
    const scene = page.locator('.architecture')
    if (await scene.count() === 0) continue
    tested++
    const canvas = scene.locator('canvas')
    await canvas.scrollIntoViewIfNeeded()
    await page.waitForFunction(() => {
      const c = document.querySelector('.architecture canvas')
      return c.getContext('2d').getImageData(c.width/2,c.height/2,1,1).data[3] > 0
    })
    const before = await canvas.screenshot()
    await scene.getByRole('button', { name: 'Rotate diagram right' }).press('Enter')
    assert.ok(!before.equals(await canvas.screenshot()))
    const buttons = scene.locator('.stages button')
    assert.equal(await buttons.count(), 3)
    for (let stage = 0; stage < 3; stage++) {
      await buttons.nth(stage).tap()
      assert.equal(await buttons.nth(stage).getAttribute('aria-pressed'), 'true')
      assert.ok((await scene.locator('p.selected').innerText()).length > 40)
    }
    await scene.getByRole('button', { name: 'Reset diagram' }).click()
    assert.equal(await buttons.first().getAttribute('aria-pressed'), 'true')
    await checkWidth(page)
  }
  assert.equal(tested, 5)
})

test('build simulation reports completion independently from success', async t => {
  const page = await visit(t, '/', 390)
  const select = page.getByLabel('Build record')
  await select.selectOption({ index: 1 })
  const reply = page.locator('.build-demo [role=status]')
  assert.match(await reply.innerText(), /failed/)
  await select.selectOption({ index: 2 })
  assert.match(await reply.innerText(), /deployment/)
  await checkWidth(page)
})

test('walkthrough content remains available without client scripts', async t => {
  const page = await visit(t, '/portfolio/rag-knowledge-assistant', 320, { javaScriptEnabled: false })
  assert.equal(await page.locator('.architecture p:visible').count(), 3)
  assert.equal(await page.locator('.architecture button:visible').count(), 0)
  await checkWidth(page)
})

test('the homepage tour loads on demand, changes projects and restores keyboard focus', async t => {
  const page = await visit(t, '/', 360, { reducedMotion: 'reduce' })
  const open = page.getByRole('button', { name: '3D project tour' })
  assert.equal(await page.locator('dialog canvas').count(), 0)
  await open.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Inside my projects' })
  const select = dialog.getByLabel('Project to explore')
  await dialog.locator('canvas').waitFor()
  assert.equal(await select.locator('option').count(), 5)
  await select.selectOption('rag-knowledge-assistant')
  await dialog.getByRole('button', { name: /Retrieval/ }).waitFor()
  assert.equal(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth), true)
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
  assert.ok(await open.evaluate(el => el === document.activeElement))
  await open.click()
  await dialog.locator('canvas').waitFor()
  await select.selectOption('multi-vendor-ecommerce')
  await dialog.getByRole('link', { name: /Read case study/ }).click()
  await page.waitForURL('**/portfolio/multi-vendor-ecommerce')
  await checkWidth(page)
})

test('the example request reaches DevOps, returns, and restarts', async t => {
  const page = await visit(t, '/portfolio/azure-devops-mcp-server', 1280)
  const next = page.locator('.advance .next')
  const prev = page.getByRole('button', { name: 'Previous step' })
  assert.ok(await prev.isDisabled())
  for (const module of ['MCP server','DevOps API','MCP server','Assistant']) {
    await next.press('Enter')
    assert.ok((await page.locator('.stages [aria-pressed=true]').innerText()).includes(module))
  }
  assert.match(await page.locator('.readout').innerText(), /failed/)
  await prev.click()
  assert.match(await page.locator('.readout').innerText(), /Return/)
  await next.click()
  await next.click()
  assert.ok(await prev.isDisabled())
  assert.match(await page.locator('.readout').innerText(), /1\/5/)
})

test('simulated tool output stays aligned with the chosen build', async t => {
  const page = await visit(t, '/', 820)
  await page.locator('.exchange summary').click()
  const record = page.getByLabel('Build record')
  for (const index of [0, 1, 2]) {
    await record.selectOption({ index })
    const data = JSON.parse(await page.locator('.exchange code').last().textContent())
    assert.equal(data.id, 42)
    assert.equal(data.state, await record.locator('option:checked').textContent())
  }
})

test('case study jump links keep the controls and progress in sync', async t => {
  const page = await visit(t, '/portfolio/azure-devops-mcp-server', 390)
  await page.waitForLoadState('networkidle')
  await page.locator('.study-jumps a[href="#approach"]').click()
  await page.waitForFunction(() => document.querySelector('#approach:target')?.getBoundingClientRect().top < innerHeight)
  assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior), 'smooth')
  const bar = page.locator('.playback i')
  const start = await bar.getAttribute('style')
  await page.locator('.advance .next').click()
  assert.notEqual(await bar.getAttribute('style'),start)
  await checkWidth(page)
})

test('reduced motion also applies after navigation and retrieval updates', async t => {
  const page = await visit(t, '/', 390, { reducedMotion: 'reduce' })
  await page.waitForLoadState('networkidle')
  await page.locator('a[href="#retrieval"]').first().click()
  await page.locator('.query button').click()
  await page.locator('.evidence').waitFor()
  assert.match(await page.locator('.evidence').innerText(), /Source/i)
  assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior), 'auto')
  await page.locator('.query input').fill('zxqwwvvv')
  await page.locator('.query button').click()
  assert.match(await page.locator('.evidence').innerText(), /No supporting source/i)
  await page.locator('.masthead a[href="/contact"]').click()
  await page.locator('.send').click()
  assert.equal(await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length),0)
  await checkWidth(page)
})

test('motion responds to system preference changes without hiding content', async t => {
  const page = await visit(t, '/', 820, { reducedMotion: 'no-preference' })
  await page.waitForLoadState('networkidle')
  assert.match(await page.locator('.masthead .current .glyph').evaluate(el => getComputedStyle(el).animationName),/icon-land/)
  await page.locator('.actions a').first().hover()
  assert.match(await page.locator('.actions a').first().evaluate(el => getComputedStyle(el).animationName), /dk-glint/)
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.locator('.outcomes summary').first().click()
  await page.locator('.outcomes details[open] p').waitFor()
  await page.waitForFunction(() => !document.getAnimations().some(a => a.playState === 'running'))
  await checkWidth(page)
})

test('fixed mobile navigation works before hydration and distinguishes a case from its parent', async t => {
  const page = await visit(t, '/portfolio/azure-devops-mcp-server', 390, { javaScriptEnabled:false, hasTouch:true })
  const menu = page.locator('.masthead nav')
  assert.equal(await menu.locator('.current').getAttribute('aria-current'),null)
  await menu.locator('a[href="/about"]').click({timeout:10000})
  await page.locator('a.btn-download').waitFor()
  assert.equal(await menu.locator('.current').getAttribute('aria-current'),'page')
})
