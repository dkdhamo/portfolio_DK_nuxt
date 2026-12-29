import assert from 'node:assert/strict'
import { test } from 'node:test'
import { base, checkWidth, visit } from './helpers.mjs'

const ready = page => page.waitForFunction(() => document.querySelector('#__nuxt')?.__vue_app__?.$nuxt?.isHydrating === false)
const phone = (width, height, more) => ({ viewport: { width, height }, hasTouch: true, isMobile: true, ...more })
/** The browser has drawn the page and reported every scroll, also on a busy computer. */
const drawn = async page => {
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
  await page.waitForTimeout(250)
}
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
  // The order of the stops is set in the admin.
  const after = await page.locator('#stop-list a').evaluateAll(links => links[links.findIndex(link => /Exam/.test(link.textContent)) + 1].getAttribute('href').slice(1))
  assert.equal(await list.isVisible(), false)
  const title = await box(page, '#tests-title'), view = await box(page, '#tests .view')
  assert.ok(title.y >= view.y + view.height && title.y < 760, 'the heading is on screen and not covered')
  await page.locator('#tests .next').tap()
  await page.waitForFunction(after => { const stop = document.getElementById(after); return Math.abs(stop.getBoundingClientRect().top - parseFloat(getComputedStyle(stop).scrollMarginTop)) < 3 }, after)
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
    // The stop with the assistant moves on to the answer.
    const part = stop === 'ai' ? '#ai .answer' : `#${stop} h2`
    if (stop === 'ai') await page.waitForTimeout(6000)
    const text = await box(page, part), scene = await box(page, '.stage'), edge = scene.y + scene.height
    assert.ok(text.y >= edge - 1 && (stop === 'ai' ? text.y + text.height < 760 : text.y < edge + 120), `${part} is at ${text.y}, the scene ends at ${edge}`)
  }
  const direct = await visit(t, '/#background', 390, phone(390, 760, { world: 'on' }))
  await arrived(direct, 'background')
  const sent = await visit(t, '/', 390, phone(390, 760, { world: 'on' }))
  await ready(sent)
  const second = await sent.locator('.stop').nth(1).getAttribute('id')
  await sent.locator('#intro .request button').tap()
  await arrived(sent, second)
})

test('phone: a glide that breaks off still arrives, and nothing pulls the page back later', async t => {
  const away = (page, stop) => page.locator('#' + stop).evaluate(stop => stop.getBoundingClientRect().top - parseFloat(getComputedStyle(stop).scrollMarginTop))
  const page = await visit(t, '/', 390, phone(390, 760, { disableGL: true }))
  await ready(page)
  await page.locator('.where').tap()
  // The push comes with the first step of the glide. Asked for later, it could come after the arrival on a busy computer.
  const pushed = page.evaluate(() => new Promise(done => addEventListener('scroll', () => { scrollBy({ top: 240, behavior: 'instant' }); done() }, { once: true })))
  await page.locator('#stop-list a[href="#projects"]').tap()
  await pushed
  await page.waitForTimeout(1200)
  assert.ok(Math.abs(await away(page, 'projects')) < 3, 'the page stands ' + await away(page, 'projects') + ' px away')
  // Screen readers move the page without touch, wheel or keys. 3D starts after that.
  const read = await visit(t, '/#background', 390, phone(390, 760, { world: 'on' }))
  await ready(read)
  await read.waitForTimeout(900)
  await read.evaluate(() => document.getElementById('tests').scrollIntoView({ behavior: 'instant' }))
  await read.locator('.journey.live').waitFor({ timeout: 20000 })
  await read.waitForTimeout(700)
  assert.ok(Math.abs(await away(read, 'tests')) < 12, 'the page stands ' + await away(read, 'tests') + ' px away')
})

test('a slow phone: an address with a stop opens exactly there', async t => {
  const page = await visit(t, '/about', 390, phone(390, 844, { disableGL: true }))
  await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: 4 })
  for (const stop of ['tests', 'projects', 'background']) {
    await page.goto(new URL('/about', base).href)
    await page.goto(new URL('/#' + stop, base).href)
    await ready(page)
    await drawn(page)
    const { top, own } = await page.locator('#' + stop).evaluate(stop => ({ top: stop.getBoundingClientRect().top, own: parseFloat(getComputedStyle(stop).scrollMarginTop) || 0 }))
    assert.ok(Math.abs(top - own) < 3, `${stop} stands at ${top}, not at ${own}`)
  }
})

test('phone: Back and a reload lead to the line and the project the visitor left', async t => {
  const page = await visit(t, '/', 390, phone(390, 844, { world: 'on', reducedMotion: 'reduce' }))
  const settled = async () => { await page.locator('.journey.live').waitFor({ timeout: 20000 }); await page.waitForTimeout(500); await drawn(page) }
  const rows = page.locator('#projects .picks li > button'), open = () => rows.evaluateAll(rows => rows.findIndex(row => row.getAttribute('aria-expanded') === 'true'))
  await settled()
  for (const [stop, address] of [['projects', '/portfolio/'], ['background', '/about']]) {
    await page.locator('#' + stop).evaluate(stop => stop.scrollIntoView({ behavior: 'instant' }))
    if (stop === 'projects') await rows.nth(2).tap()
    const link = page.locator(`#${stop} .panel a[href^="${address}"]`).filter({ visible: true }).first()
    // Into the free part between the scene and the bar at the bottom.
    await link.evaluate(link => scrollBy({ top: link.getBoundingClientRect().top - innerHeight * .65, behavior: 'instant' }))
    await drawn(page)
    const top = () => link.evaluate(link => link.getBoundingClientRect().top), before = await top(), chosen = await open()
    await link.tap()
    await page.waitForURL(url => url.pathname.startsWith(address))
    await page.locator('.journey').waitFor({ state: 'detached' })
    await page.goBack()
    await settled()
    const same = async what => {
      assert.ok(Math.abs(await top() - before) < 12, `${what}: the link of ${stop} went from ${before} to ${await top()}`)
      assert.equal(await open(), chosen)
    }
    await same('Back')
    await page.reload()
    await settled()
    await same('Reload')
  }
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

for (const [name, options, sizes] of [
  ['a turned phone', phone(390, 844), [[844, 390], [390, 844]]],
  ['a window with a new size', { viewport: { width: 1440, height: 900 } }, [[1440, 640], [720, 860], [1440, 900]]],
]) {
  test(name + ' stays at the text the visitor reads', async t => {
    const page = await visit(t, '/', options.viewport.width, { ...options, disableGL: true, reducedMotion: 'reduce' })
    await ready(page)
    // A stop at its own place, a line in the middle of a long stop, and one far down the page.
    for (const spot of ['#tests', '#projects .picks li:nth-child(4) button', '#connect .panel a']) {
      const part = page.locator(spot).first()
      await part.evaluate(part => part.scrollIntoView({ behavior: 'instant' }))
      await drawn(page)
      for (const [width, height] of sizes) {
        await page.setViewportSize({ width, height })
        await page.waitForTimeout(450)
        await drawn(page)
        const { top, own } = await part.evaluate(part => ({ top: part.getBoundingClientRect().top, own: parseFloat(getComputedStyle(part).scrollMarginTop) || 0 }))
        if (spot === '#tests') assert.ok(Math.abs(top - own) < 3, `${width} x ${height}: the stop stands at ${top}, not at ${own}`)
        else assert.ok(top >= 0 && top < height * .8, `${width} x ${height}: ${spot} went to ${top}`)
      }
    }
  })
}
