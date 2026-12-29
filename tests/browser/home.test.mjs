import assert from 'node:assert/strict'
import { test } from 'node:test'
import { base, canLose3D, checkWidth, visit } from './helpers.mjs'

const no3D = { disableGL: true }
const show = (page, id) => page.evaluate(id => scrollTo({ top: document.getElementById(id).getBoundingClientRect().top + scrollY, behavior: 'instant' }), id)
/** An empty field leads to the first stop after the start. The admin decides which one that is. A typed question leads to its answer. */
const arrived = (page, stop) => page.waitForFunction(stop => document.querySelector('.trace .here a')?.hash === '#' + (stop ?? document.querySelectorAll('.stop')[1].id), stop)

test('name, role, work and contact are readable without scripts', async t => {
  const page = await visit(t, '/', 320, { javaScriptEnabled: false })
  assert.equal(await page.locator('h1').count(), 1)
  assert.match(await page.locator('link[rel=canonical]').getAttribute('href'), /^https:\/\//)
  for (const block of await page.locator('script[type="application/ld+json"]').allTextContents()) JSON.parse(block)
  for (const id of ['search', 'workers', 'tests', 'ai', 'projects', 'background', 'connect']) assert.ok(await page.locator('#' + id + ' h2').first().isVisible(), id)
  assert.equal(await page.locator('.picks a:visible').count(), 6)
  assert.ok(await page.locator('.actions a, .moves a[href="/contact"]').first().isVisible())
  // Controls that need scripts are not offered.
  assert.equal(await page.locator('.stop button:visible:not(.picks button)').count(), 0)
  await checkWidth(page)
})

test('a slow connection: an address with a stop opens there at once, and whoever scrolls on stays there', async t => {
  const page = await visit(t, '/about', 390, no3D), y = () => page.evaluate(() => Math.round(scrollY)), scripts = /\/_nuxt\/.*\.js/
  let arrive
  const late = () => { const wait = new Promise(done => { arrive = done }); return page.route(scripts, async route => { await wait; await route.continue() }) }
  const scrollOn = async () => {
    await page.mouse.move(200, 500)
    await page.mouse.wheel(0, 700)
    await page.waitForTimeout(400)
    const before = await y()
    assert.equal(await page.evaluate(() => !!document.querySelector('#__nuxt').__vue_app__), false, 'the code has not arrived yet')
    arrive()
    await page.waitForFunction(() => document.querySelector('#__nuxt')?.__vue_app__?.$nuxt?.isHydrating === false)
    await page.waitForTimeout(1200)
    assert.ok(Math.abs(await y() - before) < 40, `the page went from ${before} to ${await y()}`)
  }
  await late()
  await page.goto(new URL('/#projects', base).href, { waitUntil: 'commit' })
  await page.waitForFunction(() => { const stop = document.getElementById('projects'); return stop && Math.abs(stop.getBoundingClientRect().top - parseFloat(getComputedStyle(stop).scrollMarginTop)) < 3 }, null, { timeout: 5000 })
  await scrollOn()
  await page.unroute(scripts)
  await late()
  await page.reload({ waitUntil: 'commit' })
  await page.waitForFunction(() => scrollY > 1000)
  await scrollOn()
})

test('a slow connection: the last button pressed and a moved slider count as soon as the scripts are there', async t => {
  const page = await visit(t, '/about', 390, { ...no3D, reducedMotion: 'reduce' }), scripts = /\/_nuxt\/.*\.js/
  const projects = page.locator('.picks button'), open = () => projects.evaluateAll(list => list.findIndex(button => button.getAttribute('aria-expanded') === 'true'))
  let arrive
  const start = async () => {
    const wait = new Promise(done => { arrive = done })
    await page.unroute(scripts)
    await page.route(scripts, async route => { await wait; await route.continue() })
    await page.goto(new URL('/', base).href, { waitUntil: 'commit' })
    await projects.nth(2).waitFor()
  }
  const ready = async () => {
    arrive()
    await page.waitForFunction(() => document.querySelector('#__nuxt')?.__vue_app__?.$nuxt?.isHydrating === false)
    await page.waitForTimeout(400)
  }
  await start()
  await page.locator('#people').press('End')
  for (const i of [1, 2]) await projects.nth(i).click()
  assert.equal(await open(), 0, 'the code has not arrived yet')
  assert.deepEqual(await page.locator('.waiting').evaluateAll((list, buttons) => list.map(button => [...document.querySelectorAll(buttons)].indexOf(button)), '.picks button'), [2], 'one button waits, and shows it')
  await ready()
  assert.equal(await open(), 2)
  assert.equal(await page.locator('.waiting').count(), 0)
  assert.equal(await page.locator('#people').inputValue(), await page.locator('#people').getAttribute('max'))
  assert.equal(await page.locator('#tests button[aria-pressed=true]').count(), 1)
  assert.match(await page.locator('#tests button[aria-pressed=true]').innerText(), /Load test/)
  // Whoever has scrolled away does not wait for the answer any more.
  await start()
  await projects.nth(1).click()
  await page.mouse.move(200, 500)
  await page.mouse.wheel(0, -3000)
  await page.waitForTimeout(400)
  await ready()
  assert.equal(await open(), 0)
  // A press that the code has answered must not count a second time. Vue marks such events, and this shows whether it still does.
  await page.evaluate(() => { window.acted = undefined })
  await projects.nth(2).click()
  assert.equal(await open(), 2)
  assert.equal(await page.evaluate(() => window.pressed), null)
})

test('Back and Forward between parts of the homepage return to the line the visitor left', async t => {
  const page = await visit(t, '/', 1440, { ...no3D, reducedMotion: 'reduce' }), y = () => page.evaluate(() => Math.round(scrollY))
  await page.waitForFunction(() => document.querySelector('#__nuxt')?.__vue_app__?.$nuxt?.isHydrating === false)
  const go = async stop => { await page.locator(`a[href="#${stop}"]`).filter({ visible: true }).first().click(); await page.waitForTimeout(1000); return y() }
  const start = await go('projects')
  await page.mouse.move(400, 500)
  await page.mouse.wheel(0, 640)
  await page.waitForTimeout(1000)
  const left = await y(), goal = await go('connect')
  assert.ok(left > start + 300 && goal > left + 1000)
  for (const [step, place] of [['goBack', left], ['goForward', goal]]) {
    await page[step]()
    await page.waitForTimeout(1500)
    assert.ok(Math.abs(await y() - place) < 3, `${step} went to ${await y()}, not to ${place}`)
  }
})

test('a typed question travels to the assistant and gets a sourced answer', async t => {
  const page = await visit(t, '/', 390, { ...no3D, reducedMotion: 'reduce' })
  const sent = []
  page.on('request', request => sent.push(request.url() + (request.postData() ?? '')))
  await page.locator('#request').fill('Where can I check a build canary?')
  await page.locator('#request').press('Enter')
  await arrived(page, 'ai')
  const answer = page.locator('.answer')
  await answer.getByText('Source:').waitFor()
  assert.equal(await answer.locator('.asked').innerText(), '“Where can I check a build canary?”')
  assert.ok(!sent.some(text => text.includes('canary')), 'the question stays in the browser')
  await page.getByRole('button', { name: 'How do I undo a release?' }).press('Enter')
  await answer.getByText('redeploy the last stable version').waitFor()
  await checkWidth(page)
})

test('a failed load test is explained with its evidence', async t => {
  const page = await visit(t, '/', 390, { ...no3D, reducedMotion: 'reduce' })
  await show(page, 'ai')
  await page.getByRole('button', { name: 'Why did the load test fail?' }).click()
  const answer = page.locator('.answer [role=status]')
  for (const source of ['Test results', 'Metrics', 'Logs', 'Likely cause']) await answer.getByText(source).waitFor()
  await checkWidth(page)
})

test('a question without an answer goes to the contact form and the receipt remembers the visit', async t => {
  const page = await visit(t, '/', 390, { ...no3D, reducedMotion: 'reduce' })
  const urls = []
  page.on('request', request => urls.push(request.url() + (request.postData() ?? '')))
  await page.locator('#request').fill('Are you free in zebra month?')
  await page.locator('#request').press('Enter')
  await arrived(page, 'ai')
  await show(page, 'search')
  await page.getByRole('button', { name: 'Send the search' }).click()
  await page.waitForTimeout(700)
  await show(page, 'ai')
  const hand = page.getByRole('button', { name: 'Send this question to me instead' })
  await hand.waitFor()
  await page.waitForTimeout(700)
  await show(page, 'connect')
  const receipt = page.locator('.receipt')
  await receipt.getByText('Asked “Are you free in zebra month?”').waitFor()
  await receipt.getByText('Searched 2,000,000 values').waitFor()
  await checkWidth(page)
  await show(page, 'ai')
  await hand.click()
  await page.waitForURL('**/contact')
  await page.waitForFunction(() => document.querySelector('#contact-message')?.value === 'Are you free in zebra month?')
  assert.ok(!urls.some(text => /zebra/.test(decodeURIComponent(text))), 'the words stay in the browser until the form is sent')
})

test('build answers separate a finished run from a passed one', async t => {
  const page = await visit(t, '/', 820, { ...no3D, reducedMotion: 'reduce' })
  await show(page, 'ai')
  await page.getByRole('button', { name: 'Did build 42 pass?' }).click()
  const record = page.getByLabel('Sample build record')
  await record.selectOption({ index: 1 })
  assert.match(await page.locator('.answer [role=status]').innerText(), /failed/)
  await record.selectOption({ index: 2 })
  assert.match(await page.locator('.answer [role=status]').innerText(), /deployment/)
})

test('the search, the workers and the exam hall respond without WebGL', async t => {
  const page = await visit(t, '/', 360, no3D)
  await show(page, 'search')
  await page.getByRole('button', { name: 'Send the search' }).click()
  await page.getByText('With 2,000,000 values the old search was refused').waitFor({ state: 'attached' })
  await page.locator('.fates').getByText('Split and answered').waitFor()
  await page.locator('#values').fill('0')
  await page.getByRole('button', { name: 'Send the search' }).click()
  await page.getByText('1,000 values are under the limit of 4,096').waitFor({ state: 'attached' })
  await show(page, 'workers')
  const workers = page.locator('.crew button')
  for (let i = 0; i < 3; i++) await workers.nth(i).click()
  assert.match(await page.locator('#workers [role=status]').innerText(), /Everything is stopped/)
  await workers.first().click()
  await workers.first().getByText('Running').waitFor()
  // The words change, so the button must not also say that it is pressed.
  assert.equal(await page.locator('.crew [aria-pressed]').count(), 0)
  await page.getByRole('button', { name: 'Send a bad event' }).click()
  await page.locator('.crew').getByText('Try 2 of 3').waitFor()
  await page.locator('#workers [role=status]').getByText(/The bad event fails/).waitFor()
  await show(page, 'tests')
  await page.getByRole('button', { name: 'Load test: 4,000' }).click()
  await page.locator('output[for=people]').getByText('4,000').waitFor()
  await page.locator('#people').fill('0')
  await page.locator('#tests [role=status]').getByText('The hall is empty').waitFor()
  assert.equal(await page.locator('.journey.live').count(), 0)
  await checkWidth(page)
})

test('each demonstration leads to its own case study', async t => {
  const page = await visit(t, '/', 1366, { ...no3D, reducedMotion: 'reduce' })
  for (const [stop, slug] of [['search', 'document-search-and-event-workers'], ['workers', 'document-search-and-event-workers'], ['tests', 'online-exam-platform'], ['ai', 'load-test-analysis-agent']]) {
    const link = page.locator('#' + stop).getByRole('link', { name: 'Read the case study' })
    assert.equal(await link.getAttribute('href'), '/portfolio/' + slug)
    assert.equal((await page.request.get(new URL('/portfolio/' + slug, page.url()).href)).status(), 200)
  }
  assert.match(await page.locator('#projects .more').innerText(), /See all \d+ projects/)
})

test('each project scene follows a request to its result and can be skipped', async t => {
  const page = await visit(t, '/', 1366, { ...no3D, reducedMotion: 'reduce' })
  const { layout } = await page.evaluate(async () => (await fetch('/api/content/home')).json())
  if (layout.blocks.homepage.hidden.includes('scenes')) return t.skip('the admin hides the project scenes')
  const scenes = page.locator('.stop[id^=project-]')
  assert.ok(await scenes.count() >= 3)
  // A project that another stop already shows is not repeated.
  assert.equal(await page.locator('#project-online-exam-platform').count(), 0)
  const scene = page.locator('#project-azure-devops-mcp-server'), main = scene.locator('.main')
  await show(page, 'project-azure-devops-mcp-server')
  await scene.getByText('Step 1 of 5').waitFor()
  for (let i = 0; i < 4; i++) await main.click()
  await scene.getByText('Build 42 failed. The status alone does not explain why.').waitFor()
  assert.equal(await main.innerText(), 'Start again')
  assert.equal(await scene.getByRole('link', { name: 'Read the case study' }).getAttribute('href'), '/portfolio/azure-devops-mcp-server')
  assert.equal((await page.request.get(new URL(await scene.locator('.still img').getAttribute('src'), page.url()).href)).status(), 200)
  await scene.getByRole('link', { name: 'Skip the projects' }).click()
  await page.waitForFunction(() => document.querySelector('.trace [aria-current]')?.getAttribute('href') === '#background')
  await page.locator('#connect').getByText('Followed a request through 1 project').waitFor()
})

test('projects open one at a time and lead to their case study', async t => {
  const page = await visit(t, '/', 390, { ...no3D, hasTouch: true })
  await show(page, 'projects')
  const picks = page.locator('.picks button')
  assert.equal(await picks.count(), 6)
  await picks.nth(2).tap()
  assert.equal(await picks.nth(2).getAttribute('aria-expanded'), 'true')
  assert.equal(await page.locator('.picks a:visible').count(), 1)
  const study = await page.locator('.picks a:visible').getAttribute('href')
  assert.match(study, /^\/portfolio\/[a-z-]+$/)
  await page.locator('.picks a:visible').tap()
  await page.waitForURL('**' + study)
})

test('the 3D world starts on demand, takes clicks and turns off for good', async t => {
  const page = await visit(t, '/', 1000, { reducedMotion: 'reduce' })
  // The test browser draws on the processor, which starts with still pictures.
  await page.mouse.move(700, 300)
  await page.waitForTimeout(1500)
  assert.equal(await page.locator('.journey.live').count(), 0)
  await page.getByRole('button', { name: '3D off' }).click()
  await page.locator('.journey.live').waitFor({ timeout: 20000 })
  await show(page, 'workers')
  const label = page.locator('.tags span', { hasText: /^Worker 3$/ })
  await page.waitForFunction(() => [...document.querySelectorAll('.tags span')].some(tag => tag.textContent === 'Worker 3' && tag.style.opacity === '1'))
  const box = await label.boundingBox()
  await page.mouse.click(box.x + box.width / 2, box.y + 45)
  await page.locator('.crew li').nth(2).getByText('Stopped').waitFor()
  await page.getByRole('button', { name: '3D on' }).click()
  assert.equal(await page.locator('.journey.live').count(), 0)
  await page.reload()
  await page.mouse.move(600, 200)
  await page.getByRole('button', { name: '3D off' }).waitFor()
  assert.equal(await page.locator('.journey.live').count(), 0)
})

test('only browsers that may start 3D fetch its engine ahead', async t => {
  const engine = async page => {
    const files = await page.evaluate(() => performance.getEntriesByType('resource').map(file => file.name).filter(name => /\/_nuxt\/.*\.js$/.test(name)))
    const texts = await Promise.all(files.map(file => fetch(file).then(answer => answer.text())))
    return texts.filter(text => text.includes('WebGLRenderer')).length
  }
  const saver = () => Object.defineProperty(navigator, 'connection', { value: { saveData: true } })
  const weak = () => Object.defineProperty(navigator, 'hardwareConcurrency', { value: 2 })
  const strong = () => Object.defineProperty(navigator, 'hardwareConcurrency', { value: 8 })
  for (const [who, options] of Object.entries({ 'the switch is off': { world: 'off' }, 'the visitor saves data': { init: saver }, 'a weak computer': { init: weak } })) {
    const page = await visit(t, '/', 390, options)
    // Nuxt waits for a quiet moment, two seconds at most.
    await page.waitForTimeout(2500)
    assert.equal(await engine(page), 0, who)
    // The switch still brings 3D.
    if (who !== 'a weak computer') continue
    await page.getByRole('button', { name: '3D off' }).click()
    await page.locator('.journey.live').waitFor()
  }
  const page = await visit(t, '/', 390, { init: strong })
  await page.locator('head > link[rel=prefetch]').first().waitFor({ state: 'attached' })
  for (let i = 0; i < 20 && !await engine(page); i++) await page.waitForTimeout(250)
  assert.ok(await engine(page), 'it is there before the first touch')
})

test('3D takes over from the still picture without an empty moment', async t => {
  const page = await visit(t, '/', 1366, { world: 'on', init: () => new MutationObserver(() => {
    if (window.first || !document.querySelector('.journey.live')) return
    const stage = getComputedStyle(document.querySelector('.stage')), still = getComputedStyle(document.querySelector('.stop.first .still'))
    window.first = { stage: stage.visibility + ' ' + stage.opacity, still: still.display !== 'none' && Number(still.opacity) > .5 }
  }).observe(document, { subtree: true, attributes: true, attributeFilter: ['class'] }) })
  await page.locator('.stage.on').waitFor()
  assert.deepEqual(await page.evaluate(() => window.first), { stage: 'visible 1', still: true })
  // Afterwards the still pictures are gone, and the ones further down are never loaded.
  await page.waitForFunction(() => getComputedStyle(document.querySelector('.stop.first .still')).display === 'none')
  await show(page, 'background')
  await page.waitForTimeout(500)
  assert.equal(await page.evaluate(() => performance.getEntriesByType('resource').some(file => file.name.endsWith('/background.webp'))), false)
})

test('the 3D world returns by itself after the browser took it away', async t => {
  const page = await visit(t, '/', 1200, { world: 'on', init: canLose3D })
  const button = page.locator('[data-3d-switch]')
  await page.locator('.stage.on').waitFor()
  await page.waitForFunction(() => !localStorage.getItem('dk-3d-start'))
  await page.evaluate(() => take3D(true))
  await page.locator('.stage:not(.on)').waitFor({ state: 'attached' })
  assert.equal(await button.getAttribute('aria-pressed'), 'false')
  await page.evaluate(() => take3D(false))
  await page.locator('.stage.on').waitFor()
  assert.equal(await button.getAttribute('aria-pressed'), 'true')
})

test('after 3D made the browser hang, pages open without it and the switch still starts it', async t => {
  const page = await visit(t, '/', 1200, { world: 'on', init: () => localStorage.setItem('dk-3d-start', String(Date.now() - 60000)) })
  const button = page.locator('[data-3d-switch][aria-pressed=false]')
  await button.waitFor()
  await page.mouse.move(500, 300)
  await page.waitForTimeout(1000)
  assert.equal(await page.locator('.stage.on').count(), 0)
  await button.click()
  await page.locator('.stage.on').waitFor()
  // It worked this time, so the next page may start 3D again.
  await page.waitForFunction(() => !localStorage.getItem('dk-3d-start'))
})

test('a page that is loaded again right after a crash opens without 3D', async t => {
  const page = await visit(t, '/', 1200, { world: 'on' })
  await page.locator('.stage.on').waitFor()
  await page.waitForFunction(() => !localStorage.getItem('dk-3d-start'))
  // A crashed tab leaves this note behind.
  await page.evaluate(() => localStorage.setItem('dk-3d-start', String(Date.now())))
  await page.reload()
  await page.locator('[data-3d-switch][aria-pressed=false]').waitFor()
  await page.waitForTimeout(1000)
  assert.equal(await page.locator('.stage.on').count(), 0)
})

test('a tab opened in the background starts 3D when the visitor looks at it', async t => {
  const page = await visit(t, '/', 1200, { world: 'on', init: () => Object.defineProperty(document, 'hidden', { configurable: true, get: () => !window.seen }) })
  await page.waitForTimeout(1500)
  assert.equal(await page.evaluate(() => localStorage.getItem('dk-3d-start')), null)
  assert.equal(await page.locator('.stage.on').count(), 0)
  await page.evaluate(() => { window.seen = true; document.dispatchEvent(new Event('visibilitychange')) })
  await page.locator('.stage.on').waitFor()
})

test('the trace bar links to every stop and reduced motion jumps without animation', async t => {
  const page = await visit(t, '/', 1280, { ...no3D, reducedMotion: 'reduce' })
  const links = page.locator('.trace a')
  assert.equal(await links.count(), await page.locator('.stop').count())
  await page.locator('.trace a[href="#projects"]').click()
  await page.waitForFunction(() => document.querySelector('.trace [aria-current]')?.getAttribute('href') === '#projects')
  assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior), 'auto')
  await page.waitForFunction(() => !document.getAnimations().some(item => item.playState === 'running'))
  await checkWidth(page)
})

test('the first screen fits a small laptop window and names the current employer', async t => {
  const page = await visit(t, '/', 1366, { viewport: { width: 1366, height: 625 } })
  const bar = await page.locator('.trace').boundingBox()
  for (const control of ['#intro .request button', '.stop.first .moves a:last-child']) {
    const box = await page.locator(control).boundingBox()
    assert.ok(box.y + box.height <= bar.y, control + ' is hidden behind the bottom bar')
  }
  const { info } = await page.evaluate(async () => (await fetch('/api/content/personal')).json())
  const place = info.currentRole?.split(/ at (.+)/)[1]
  if (place) assert.match(await page.locator('.stop.first .role').innerText(), new RegExp('now at ' + place, 'i'))
})

test('a question about the person is answered from the site, with its source, and can still be sent', async t => {
  const page = await visit(t, '/', 390, { ...no3D, reducedMotion: 'reduce' })
  await show(page, 'ai')
  const own = page.locator('.questions button').last(), company = (await own.innerText()).match(/^What did you build at (.+)\?$/)?.[1]
  assert.ok(company)
  await own.click()
  const answer = page.locator('.answer')
  await answer.locator('strong').filter({ hasText: company }).waitFor()
  assert.equal(await answer.locator('a.handoff').getAttribute('href'), '/about')
  await answer.getByRole('button', { name: 'Ask me yourself' }).waitFor()
  await checkWidth(page)
  // A question the site cannot answer gets no made-up answer.
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
  await page.locator('#request').fill('What is your favourite pizza?')
  await page.locator('#request').press('Enter')
  await arrived(page, 'ai')
  await answer.getByRole('button', { name: 'Send this question to me instead' }).waitFor()
  assert.equal(await answer.locator('a.handoff').count(), 0)
})

test('the example in the start field fits a small phone, the assistant can answer it, and a profile opens beside the page', async t => {
  const page = await visit(t, '/', 360, { ...no3D, reducedMotion: 'reduce' }), field = page.locator('#request'), answer = page.locator('.answer')
  const example = await field.getAttribute('placeholder')
  const [text, room] = await field.evaluate(input => {
    const style = getComputedStyle(input), pen = document.createElement('canvas').getContext('2d')
    pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
    return [pen.measureText(input.placeholder).width, input.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)]
  })
  assert.ok(text <= room, `"${example}" needs ${Math.round(text)} px and has ${Math.round(room)} px`)
  await field.press('Enter')
  await arrived(page)
  await show(page, 'ai')
  await answer.getByText('Source: my skills').waitFor()
  assert.equal(await answer.locator('.asked').innerText(), `“${example}”`)
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
  await field.fill('whats ur linkedin?')
  await field.press('Enter')
  await arrived(page, 'ai')
  const link = answer.getByRole('link', { name: 'Open LinkedIn' })
  await link.waitFor()
  assert.match(await link.getAttribute('href'), /^https:\/\/www\.linkedin\.com\//)
  assert.deepEqual([await link.getAttribute('target'), await link.getAttribute('data-track')], ['_blank', 'social:linkedin'])
  await checkWidth(page)
})

test('more questions can be typed at the assistant, also before the scripts arrive, and the same question can be sent again', async t => {
  let release
  const wait = new Promise(done => { release = done })
  const page = await visit(t, '/about', 1366, { ...no3D, reducedMotion: 'reduce' }), field = page.locator('#ask'), answer = page.locator('.answer strong'), asked = page.locator('.asked')
  await page.route(/\/_nuxt\/.*\.js/, async route => { await wait; await route.fallback() })
  await page.goto(new URL('/', page.url()).href, { waitUntil: 'commit' })
  // Nobody can type before the styles are there, because the page is still empty.
  await page.waitForFunction(() => { const row = document.querySelector('#ask')?.parentElement; return row && getComputedStyle(row).display === 'flex' })
  await field.evaluate(input => input.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await field.fill('Where do you live?')
  await field.press('Enter')
  release()
  await answer.filter({ hasText: 'I am based in' }).waitFor()
  assert.equal(await asked.innerText(), '“Where do you live?”')
  // With a real keyboard the next question follows at once. An empty field asks its example.
  await field.fill('Can I see your resume?')
  await field.press('Enter')
  await answer.filter({ hasText: 'My resume is' }).waitFor()
  assert.equal(await field.inputValue(), '')
  assert.equal(await page.evaluate(() => document.activeElement.id), 'ask')
  await page.keyboard.press('Enter')
  await answer.filter({ hasText: /^Mostly / }).waitFor()
  assert.equal(await asked.innerText(), `“${await field.getAttribute('placeholder')}”`)
  // From the start, twice the same question with another one in between.
  for (const between of ['Did build 42 pass?', '']) {
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
    await page.locator('#request').fill('Do you know Kafka?')
    await page.locator('#request').press('Enter')
    await arrived(page, 'ai')
    await answer.filter({ hasText: 'Kafka' }).waitFor()
    if (between) { await page.getByRole('button', { name: between }).click(); await answer.filter({ hasNotText: 'Kafka' }).waitFor() }
  }
  await checkWidth(page)
})

test('the assistant fits a laptop window, and only what is below an answer moves', async t => {
  const place = page => page.evaluate(() => {
    const box = part => document.querySelector(part).getBoundingClientRect()
    return { above: ['#ai h2', '#ai .questions', '#ai .answer'].map(part => Math.round(box(part).top + scrollY)), field: box('#ask').top + scrollY, end: box('#ai .note').bottom, fieldEnd: box('#ai .request').bottom, bar: box('.trace').top, view: box('#ai .view').height }
  })
  for (const [width, height] of [[1440, 789], [1366, 641], [1280, 593]]) {
    const page = await visit(t, '/', width, { ...no3D, viewport: { width, height } })
    await page.evaluate(() => document.getElementById('ai').scrollIntoView({ behavior: 'instant' }))
    const start = await place(page)
    assert.ok(start.fieldEnd <= start.bar && (height < 600 || start.end <= start.bar), `${width} x ${height}: the field ends at ${start.fieldEnd}, the text at ${start.end}, the bar starts at ${start.bar}`)
    // The picture and its hint belong to the window, however long the text is.
    assert.ok(start.view <= height + 1, 'the scene is ' + start.view + ' px high')
    let last = start
    for (const question of ['Which databases do you know?', 'Where do you live?']) {
      await page.locator('#ask').fill(question)
      await page.locator('#ask').press('Enter')
      await page.locator('.talk').getByText('Looking it up').waitFor()
      const waiting = await place(page)
      if (last !== start) assert.ok(Math.abs(waiting.field - last.field) < 1, `the field moved from ${last.field} to ${waiting.field}`)
      await page.locator('.talk').getByText('Source:').waitFor()
      last = await place(page)
      assert.deepEqual([waiting.above, last.above], [start.above, start.above])
    }
    await page.close()
  }
})

test('every link says where it leads, changing numbers stay quiet, and no arrow stands alone', async t => {
  const page = await visit(t, '/', 320, { ...no3D, reducedMotion: 'reduce' })
  await page.evaluate(() => { for (const part of document.querySelectorAll('.picks li > div')) part.style.display = 'block' })
  await page.locator('#ask').fill('What is your favourite pizza?')
  await page.locator('#ask').press('Enter')
  await page.getByRole('button', { name: 'Send this question to me instead' }).waitFor()
  const { twice, loud, alone } = await page.evaluate(() => {
    const places = {}, alone = []
    for (const link of document.querySelectorAll('main a')) {
      const name = [...link.childNodes].filter(node => node.ariaHidden !== 'true').map(node => node.textContent).join('').trim()
      ;(places[name] ??= new Set()).add(link.getAttribute('href'))
    }
    for (const arrow of document.querySelectorAll('main :is(a, button) > [aria-hidden=true]:last-child')) {
      const words = arrow.previousSibling, line = document.createRange()
      if (!arrow.getClientRects().length || words?.nodeType !== 3 || !words.data.trim()) continue
      line.selectNodeContents(words)
      if (arrow.getBoundingClientRect().top > [...line.getClientRects()].at(-1).bottom - 4) alone.push(arrow.parentElement.textContent)
    }
    return { twice: Object.keys(places).filter(name => !name || places[name].size > 1), loud: [...document.querySelectorAll('output')].filter(output => output.ariaLive !== 'off').length, alone }
  })
  assert.deepEqual([twice, loud, alone], [[], 0, []])
  await checkWidth(page)
})

test('on a phone every press shows its result, and a typed question its answer', async t => {
  const page = await visit(t, '/', 390, { ...no3D, reducedMotion: 'reduce', viewport: { width: 390, height: 740 }, isMobile: true, hasTouch: true })
  /** The part of the page between the scene, which stays at the top, and the navigation at the bottom. */
  const seen = (stop, part) => page.waitForFunction(([stop, part]) => {
    const box = document.querySelector('#' + stop + ' ' + part).getBoundingClientRect(), bar = document.querySelector('.masthead nav').getBoundingClientRect()
    return box.height && box.top >= document.querySelector('#' + stop + ' .view').getBoundingClientRect().bottom && box.bottom <= bar.top
  }, [stop, part])
  /** Brings a control just above the navigation, or just below the scene. */
  const place = (control, low) => control.evaluate((node, low) => {
    for (let i = 0; i < 2; i++) {
      const box = node.getBoundingClientRect(), scene = node.closest('.stop').querySelector('.view').getBoundingClientRect()
      scrollBy({ top: low ? box.bottom + 6 - document.querySelector('.masthead nav').getBoundingClientRect().top : box.top - 6 - scene.bottom, behavior: 'instant' })
    }
  }, low)
  await page.locator('#request').fill('Do you know Kafka?')
  await page.locator('#request').press('Enter')
  await arrived(page, 'ai')
  // The focus goes along, so the keyboard of the phone closes.
  assert.equal(await page.evaluate(() => document.activeElement.id), 'ai')
  await seen('ai', '.talk')
  await seen('ai', '.answer .request div')
  // An empty field starts the journey instead. Someone who scrolls to the answer later keeps their place.
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
  await page.locator('#request').fill('')
  await page.locator('#request').press('Enter')
  await arrived(page)
  if (await page.evaluate(() => document.activeElement.id) !== 'ai') {
    await show(page, 'ai')
    const y = await page.evaluate(() => scrollY)
    await page.locator('.answer').getByText('Source:').waitFor()
    assert.equal(await page.evaluate(() => scrollY), y)
  }
  for (const [stop, control, result] of [['ai', '.questions button:first-child', '.talk'], ['ai', '.questions button:last-child', '.talk'], ['search', '.main', '.fates'], ['workers', '.main', '.result'], ['tests', '.switch button:last-child', '.result']]) {
    const button = page.locator('#' + stop + ' ' + control)
    await place(button, true)
    await button.tap()
    await seen(stop, result)
  }
  // The project that was open closes above the pressed one, which stays under the finger.
  for (const low of [true, false]) {
    const project = page.locator('.picks li').nth(low ? 4 : 5).locator('button')
    await place(project, low)
    await project.tap()
    await seen('projects', '.picks .open button')
    await seen('projects', '.picks .open p')
  }
})

test('a request sent before the scripts arrive is not lost', async t => {
  let release
  const wait = new Promise(done => { release = done })
  const page = await visit(t, '/about', 390, { ...no3D, reducedMotion: 'reduce' })
  await page.route('**/_nuxt/**/*.js', async route => { await wait; await route.fallback() })
  await page.route('**/_nuxt/*.js', async route => { await wait; await route.fallback() })
  await page.goto(new URL('/', page.url()).href, { waitUntil: 'commit' })
  await page.locator('#request').pressSequentially('Where can I check a build canary?')
  await page.locator('#request').press('Enter')
  assert.equal(new URL(page.url()).search, '')
  release()
  await arrived(page, 'ai')
  assert.equal(await page.locator('#request').inputValue(), 'Where can I check a build canary?')
})

test('small windows and strong zoom leave room to read and to type', async t => {
  for (const [width, height] of [[375, 500], [320, 454], [360, 380], [320, 256]]) {
    const page = await visit(t, '/', width, { ...no3D, reducedMotion: 'reduce', viewport: { width, height } })
    await checkWidth(page)
    for (const target of ['h1', '#request', '#search .panel button', '#ask', '#connect .moves a']) {
      const seen = await page.locator(target).first().evaluate(node => {
        node.scrollIntoView({ block: 'nearest', behavior: 'instant' })
        const area = node.getBoundingClientRect(), hit = document.elementFromPoint(area.x + Math.min(20, area.width / 2), area.y + area.height / 2)
        return node === hit || node.contains(hit)
      })
      assert.ok(seen, `${target} is not covered at ${width} x ${height}`)
    }
    // Nothing but the navigation at the bottom stays in place while the text scrolls.
    const kept = await page.evaluate(() => { scrollTo({ top: 900, behavior: 'instant' }); return [.1, .3, .5, .7].map(y => document.elementFromPoint(innerWidth / 2, innerHeight * y)?.closest('.masthead, .view, .trace')?.className ?? '') })
    assert.deepEqual(kept.filter(name => /masthead|trace/.test(name)), [], `${width} x ${height}`)
    await page.close()
  }
})

test('long dates, employers and names from the admin stay inside the window, on phones and in the bar of stops', async t => {
  const long = 'Engineering documentation platform integration with internationalization'
  for (const [width, options] of [[320, { isMobile: true, hasTouch: true }], [390, { isMobile: true, hasTouch: true }], [900, {}], [1366, {}]]) {
    const page = await visit(t, '/', width, { ...no3D, ...options })
    await page.waitForFunction(() => document.querySelector('#__nuxt')?.__vue_app__?.$nuxt?.isHydrating === false)
    const tag = await page.evaluate(long => {
      for (const node of document.querySelectorAll('.roles :is(b, span, time), .walk li, .where span, .trace a[href="#projects"] span')) node.textContent = long
      // The admin allows 16 letters for these four.
      for (const name of ['search', 'workers', 'tests', 'ai']) document.querySelector(`.trace a[href="#${name}"] span`).textContent = 'Internationalize'
      // A name tag in the 3D scenes, which are off here.
      const tag = document.querySelector('.stage .tags').appendChild(document.createElement('span'))
      tag.textContent = long + long
      return tag.offsetWidth
    }, long)
    await checkWidth(page)
    assert.ok(tag > 200 && tag < Math.min(width, 400), `a name tag is ${tag} px wide at ${width}`)
    // Contact and the 3D switch are the last two. Both stay in reach.
    const last = await page.locator('.trace li:last-child a, .trace .depth').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect()).filter(place => place.width).map(place => place.right))
    assert.ok(last.length && last.every(right => right <= width), `the bar ends at ${last} in a window of ${width} px`)
  }
})
test('nothing is cut off or broken in two when a visitor makes all text twice as large', async t => {
  const page = await visit(t, '/', 390, { ...no3D, reducedMotion: 'reduce', init: () => addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '200%' }) })
  for (const path of ['/', '/about', '/portfolio', '/portfolio/online-exam-platform', '/contact']) {
    if (path !== '/') await page.goto(new URL(path, page.url()).href)
    for (const [width, height] of [[320, 700], [390, 760], [667, 375], [768, 1024], [900, 700], [1280, 760]]) {
      await page.setViewportSize({ width, height })
      const wrong = await page.evaluate(() => {
        const found = [], line = (node, from, to) => { const range = document.createRange(); range.setStart(node, from); range.setEnd(node, to); return [...range.getClientRects()] }
        for (const heading of document.querySelectorAll('h1, h2, h3')) {
          const walk = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT)
          for (let node; node = walk.nextNode();) for (const word of node.textContent.matchAll(/[^\s\-–—]+/g)) {
            const places = line(node, word.index, word.index + word[0].length)
            if (new Set(places.map(place => Math.round(place.top))).size > 1 || places.some(place => place.right > innerWidth + 1)) found.push(word[0])
          }
        }
        return found
      })
      assert.deepEqual(wrong, [], `${path} at ${width} x ${height}`)
      await checkWidth(page)
      // The names in the bar of stops, and the switch after them, stand beside each other.
      const bar = await page.locator('.trace li:not(.part) span, .trace button.depth').evaluateAll(nodes => nodes.filter(node => node.getClientRects().length).map(node => node.getBoundingClientRect()).map(({ left, right }) => [left, right]))
      if (width >= 900) bar.forEach(([left, right], i) => assert.ok(right <= width && left >= (bar[i - 1]?.[1] ?? 0), `stop ${i + 1} at ${width}`))
    }
  }
})
