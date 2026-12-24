import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkWidth, visit } from './helpers.mjs'

const ready = page => page.waitForFunction(() => document.querySelector('#__nuxt')?.__vue_app__?.$nuxt?.isHydrating === false)
const phone = (width, height, more) => ({ viewport: { width, height }, hasTouch: true, isMobile: true, ...more })
const box = (page, selector) => page.locator(selector).first().boundingBox()

for (const [name, width, height] of [['phone', 390, 760], ['tablet', 820, 1180]]) {
  test(`${name}: the bar stays in place and the scene never crosses it`, async t => {
    const page = await visit(t, '/', width, phone(width, height, { world: 'on', reducedMotion: 'reduce' }))
    await page.locator('.journey.live').waitFor({ timeout: 20000 })
    for (const y of [0, 60, 500, 60, 0]) {
      await page.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), y)
      const bar = await box(page, '.masthead'), stage = await box(page, '.stage')
      assert.equal(bar.y, 0); assert.equal(bar.x, 0); assert.equal(Math.round(bar.width), width)
      assert.ok(stage.y >= bar.y + bar.height - 1, `scene starts at ${stage.y}, bar ends at ${bar.y + bar.height}`)
    }
    await checkWidth(page)
  })
}

test('phone: the list of stops opens, closes and jumps', async t => {
  const page = await visit(t, '/', 390, phone(390, 760, { disableGL: true, reducedMotion: 'reduce' }))
  await ready(page)
  const button = page.locator('.where'), list = page.locator('#stop-list')
  await button.tap()
  assert.equal(await list.locator('a:visible').count(), await page.locator('.stop').count())
  const area = await box(page, '#stop-list')
  assert.ok(area.y + area.height <= 760, 'the whole list fits on screen')
  await page.keyboard.press('Escape')
  assert.equal(await list.isVisible(), false)
  await button.tap()
  await list.getByRole('link', { name: 'Exam' }).tap()
  await page.waitForFunction(() => /Exam/.test(document.querySelector('.where').textContent))
  assert.equal(await list.isVisible(), false)
  const title = await box(page, '#tests-title'), view = await box(page, '#tests .view')
  assert.ok(title.y >= view.y + view.height && title.y < 760, 'the heading is on screen and not covered')
  await page.locator('#tests .next').tap()
  await page.waitForFunction(() => /AI/.test(document.querySelector('.where').textContent))
})

test('phone held sideways: the menu is at the top and text and scene sit side by side', async t => {
  const page = await visit(t, '/', 844, phone(844, 390, { disableGL: true }))
  const menu = await box(page, '.masthead nav'), panel = await box(page, '#intro .panel'), view = await box(page, '#intro .view')
  assert.ok(menu.y < 70)
  assert.ok(panel.x + panel.width <= view.x + 4, 'text and scene do not overlap')
  await checkWidth(page)
})

test('touch screens read "tap" and "swipe" instead of "click" and "drag"', async t => {
  const page = await visit(t, '/', 390, phone(390, 760, { world: 'on', reducedMotion: 'reduce' }))
  await page.locator('.journey.live').waitFor({ timeout: 20000 })
  const hint = await page.locator('#intro .hint').innerText()
  assert.match(hint, /Swipe to turn\. Tap to send/)
  assert.doesNotMatch(hint, /click|drag/i)
})

for (const [name, width, height] of [['phone', 390, 760], ['tablet', 820, 1180], ['sideways phone', 844, 390]]) {
  test(`${name}: the letter stays in sight while writing and never covers the field`, async t => {
    const page = await visit(t, '/contact', width, phone(width, height, { reducedMotion: 'reduce' }))
    await ready(page)
    for (const field of ['name', 'email', 'subject', 'message']) {
      await page.locator('#contact-' + field).focus()
      const scene = await box(page, '.scene-view'), input = await box(page, '#contact-' + field)
      assert.ok(input.x >= scene.x + scene.width || input.y >= scene.y + scene.height, field + ' is covered')
      assert.ok(input.y < height, field + ' is on screen')
      if (field === 'message') assert.ok(scene.y >= 0 && scene.y + scene.height <= height, 'the letter is in sight')
    }
    await checkWidth(page)
  })
}

test('phone: the letter leads to the next empty field, and Send never loses a tap', async t => {
  const page = await visit(t, '/contact', 390, phone(390, 760, { world: 'on' }))
  await page.locator('.scene-view.ready').waitFor({ timeout: 20000 })
  await page.locator('#contact-name').fill('Test visitor')
  await page.locator('#contact-name').blur()
  await page.locator('.by-touch', { hasText: '1 of 3 lines written' }).waitFor()
  const scene = await box(page, '.scene-view canvas')
  await page.touchscreen.tap(scene.x + scene.width * .38, scene.y + scene.height * .55)
  await page.waitForFunction(() => document.activeElement?.id === 'contact-email')
  await page.getByRole('button', { name: 'Send Message' }).tap()
  // The message was never touched, so only a delivered tap on Send can mark it. An error that moves the button would lose the tap.
  await page.locator('#contact-message[aria-invalid=true]').waitFor()
  assert.equal(await page.evaluate(() => document.activeElement.id), 'contact-email')
})
