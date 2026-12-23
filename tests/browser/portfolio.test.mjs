import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkWidth, visit } from './helpers.mjs'

test('professional case study distinguishes build success from release', async t => {
  const page = await visit(t, '/portfolio', 768)
  await page.locator('.pf-card[href*="azure-devops-mcp-server"]').click()
  await page.locator('.lookup summary').last().click()
  assert.match(await page.locator('.lookup[open]').innerText(), /deployment/)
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

test('walkthrough content remains available without client scripts', async t => {
  const page = await visit(t, '/portfolio/rag-knowledge-assistant', 320, { javaScriptEnabled: false })
  assert.equal(await page.locator('.architecture p:visible').count(), 3)
  assert.equal(await page.locator('.architecture button:visible').count(), 0)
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

test('fixed mobile navigation works before hydration and distinguishes a case from its parent', async t => {
  const page = await visit(t, '/portfolio/azure-devops-mcp-server', 390, { javaScriptEnabled:false, hasTouch:true })
  const menu = page.locator('.masthead nav')
  assert.equal(await menu.locator('.current').getAttribute('aria-current'),null)
  await menu.locator('a[href="/about"]').click({timeout:10000})
  await page.locator('a.btn-download').waitFor()
  assert.equal(await menu.locator('.current').getAttribute('aria-current'),'page')
})

test('homepage styles stay on the homepage', async t => {
  const page = await visit(t, '/portfolio/azure-devops-mcp-server', 1280)
  assert.notEqual(await page.locator('.architecture .trace').evaluate(node => getComputedStyle(node).position), 'fixed')
})
