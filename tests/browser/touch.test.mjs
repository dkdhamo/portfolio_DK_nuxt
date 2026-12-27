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
  const page = await visit(t, '/', 390, phone(390, 800, { world: 'on', reducedMotion: 'reduce' }))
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
  await page.getByRole('button', { name: 'Send message' }).tap()
  // The message was never touched, so only a delivered tap on Send can mark it. An error that moves the button would lose the tap.
  await page.locator('#contact-message[aria-invalid=true]').waitFor()
  assert.equal(await page.evaluate(() => document.activeElement.id), 'contact-email')
})

for (const [width, height] of [[360, 640], [390, 664], [375, 553]]) {
  test(`phone with browser bars, ${width} x ${height}: the request box is in view and name tags never cover each other`, async t => {
    const page = await visit(t, '/', width, phone(width, height, { world: 'on', reducedMotion: 'reduce' }))
    await page.locator('.journey.live').waitFor({ timeout: 20000 })
    const request = await box(page, '.request div'), bar = await box(page, 'nav[aria-label="Main navigation"]')
    assert.ok(request.y + request.height < bar.y, `the request box ends at ${request.y + request.height}, the bar starts at ${bar.y}`)
    for (const id of await page.locator('.stop').evaluateAll(stops => stops.map(stop => stop.id).filter(Boolean))) {
      await page.evaluate(id => document.getElementById(id).scrollIntoView({ behavior: 'instant' }), id)
      await page.waitForTimeout(500)
      const covered = await page.locator('.stage .tags').evaluate(layer => {
        const tags = [...layer.children].filter(tag => tag.style.opacity === '1' && tag.textContent).map(tag => [tag.textContent, tag.getBoundingClientRect()])
        return tags.flatMap(([name, a], i) => tags.slice(i + 1).filter(([, b]) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1).map(([other]) => name + ' / ' + other))
      })
      assert.deepEqual(covered, [], id)
    }
  })
}

test('phone: a link to a stop and "Send it" arrive there, also when 3D starts on the way', async t => {
  const arrived = async (page, stop) => {
    await page.locator('.journey.live').waitFor({ timeout: 20000 })
    await page.waitForFunction(() => new Promise(done => { const y = scrollY; setTimeout(() => done(y > 0 && y === scrollY), 400) }))
    const title = await box(page, `#${stop} h2`), scene = await box(page, '.stage'), edge = scene.y + scene.height
    assert.ok(title.y >= edge - 1 && title.y < edge + 120, `${stop}: the heading is at ${title.y}, the scene ends at ${edge}`)
  }
  const direct = await visit(t, '/#background', 390, phone(390, 760, { world: 'on' }))
  await arrived(direct, 'background')
  const sent = await visit(t, '/', 390, phone(390, 760, { world: 'on' }))
  await ready(sent)
  const second = await sent.locator('.stop').nth(1).getAttribute('id')
  await sent.locator('.request button').tap()
  await arrived(sent, second)
})

test('phone: the photo never covers the words beside it', async t => {
  const page = await visit(t, '/', 320, phone(320, 568, { disableGL: true, reducedMotion: 'reduce' }))
  if (!await page.locator('.face').count()) return
  for (const [size, employer] of [['100%'], ['130%'], ['100%', 'A Company With A Much Longer Name Than Usual']]) {
    await page.evaluate(([size, employer]) => {
      document.documentElement.style.fontSize = size
      if (employer) document.querySelector('.stop.first .role span').append(' at ' + employer)
    }, [size, employer])
    for (const [width, height] of [[320, 454], [320, 568], [344, 700], [360, 640], [390, 664], [412, 800], [820, 1180]]) {
      await page.setViewportSize({ width, height })
      const covered = await page.evaluate(() => {
        const photo = document.querySelector('.face').getBoundingClientRect(), walk = document.createTreeWalker(document.querySelector('.stop.first .panel'), NodeFilter.SHOW_TEXT), found = []
        for (let node; node = walk.nextNode();) {
          const range = document.createRange()
          range.selectNodeContents(node)
          for (const line of range.getClientRects()) if (line.width && line.right > photo.left + 1 && line.left < photo.right && line.bottom - 4 > photo.top && line.top + 4 < photo.bottom) found.push(node.textContent.trim())
        }
        return found
      })
      assert.deepEqual(covered, [], `${width} x ${height}, text ${size}`)
    }
  }
})

test('phone: a window without room for a scene shows still pictures, and 3D returns with the room', async t => {
  const page = await visit(t, '/', 390, phone(390, 760, { world: 'on', reducedMotion: 'reduce' }))
  const live = page.locator('.journey.live'), still = page.locator('.journey:not(.live)')
  await live.waitFor({ timeout: 20000 })
  // The keyboard of some apps makes the window short. The scene stays while someone writes.
  await page.locator('#request').focus()
  await page.setViewportSize({ width: 390, height: 430 })
  await page.waitForTimeout(300)
  assert.equal(await live.count(), 1)
  await page.setViewportSize({ width: 390, height: 760 })
  await page.locator('#request').blur()
  await page.setViewportSize({ width: 390, height: 430 })
  await still.waitFor()
  assert.ok(await page.locator('.stop.first .view img:visible').count())
  await page.setViewportSize({ width: 390, height: 760 })
  await live.waitFor({ timeout: 20000 })
})
