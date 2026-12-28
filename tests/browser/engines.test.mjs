import { test } from 'node:test'
import assert from 'node:assert/strict'
import { firefox, webkit } from 'playwright-core'

const base = new URL(process.env.PORTFOLIO_URL || 'http://127.0.0.1:3011')
assert.ok(base.protocol === 'http:' && ['127.0.0.1','localhost'].includes(base.hostname))

for (const engine of [firefox, webkit]) {
  test(engine.name() + ' keyboard, touch and responsive navigation', async t => {
    const browser = await engine.launch()
    t.after(() => browser.close())
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce' })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.route('**/*', route => {
      const url = new URL(route.request().url())
      if (url.origin !== base.origin) return route.abort()
      return url.pathname.startsWith('/api/track') ? route.fulfill({ status: 204 }) : route.continue()
    })
    await page.goto(base.href, { waitUntil: 'networkidle' })
    const fits = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= page.viewportSize().width)
    await fits()
    await page.locator('#request').fill('Why did a test fail?')
    await page.keyboard.press('Enter')
    if (errors.length) assert.fail(errors.join(' / '))
    await page.locator('#ai').scrollIntoViewIfNeeded()
    await page.getByRole('button', { name: 'How do I undo a release?' }).click()
    await page.getByText('redeploy the last stable version').waitFor()
    await page.locator('nav a[href="/portfolio"]').tap()
    await page.locator('.pf-card').first().click()
    await page.locator('.architecture').waitFor()
    for (const [width, height] of [[320,640],[844,390],[820,1180],[1440,900]]) {
      await page.setViewportSize({width,height})
      await fits()
    }
    await page.locator('.masthead a[href="/contact"]').click()
    await page.locator('.send').click()
    assert.equal(await page.locator('#contact-name').getAttribute('aria-invalid'), 'true')
    assert.deepEqual(errors, [])
  })
}
