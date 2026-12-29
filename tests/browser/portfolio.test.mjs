import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { test } from 'node:test'
import { base, canLose3D, checkWidth, visit } from './helpers.mjs'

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
    await page.getByRole('button', { name: 'Send message' }).click()
    const name = page.locator('#contact-name')
    assert.equal(await name.getAttribute('aria-invalid'), 'true')
    assert.equal(await name.evaluate(n => document.activeElement === n), true)
    assert.equal(await nav.isVisible(), false)
    await name.fill('Test visitor')
    await page.locator('#contact-email').fill('visitor@example.invalid')
    await page.locator('#contact-message').fill('A local preview message for the contact form.')
    await page.route('**/api/contact', route => route.fulfill({ json: { success: true } }))
    await page.getByRole('button', { name: 'Send message' }).tap()
    await page.locator('button.sent').waitFor()
    await page.getByRole('status').getByText('Thank you, Test visitor. I will reply to visitor@example.invalid.').waitFor()
    assert.equal(await name.inputValue(), '')
    await checkWidth(page)
  })
}

test('private revision history requires authentication', async t => {
  const page = await visit(t, '/', 1024)
  const refused = await page.evaluate(async () => {
    const calls = [
      ['GET', 'home'], ['GET', 'projects'], ['GET', 'contacts'], ['GET', 'media'], ['GET', 'files'], ['GET', 'entries/skills'], ['GET', 'personal'], ['GET', 'activity'], ['GET', 'analytics'],
      ['PUT', 'home'], ['POST', 'entries/skills'], ['PUT', 'entries/skills/order'], ['PUT', 'entries/skills/1/visibility'], ['DELETE', 'entries/skills/1'],
      ['PUT', 'projects/order'], ['PUT', 'projects/1/visibility'], ['DELETE', 'projects/1'], ['POST', 'files'], ['DELETE', 'files/1'],
      ['POST', 'media'], ['PUT', 'media/1'], ['DELETE', 'media/1'], ['PUT', 'contacts/1'], ['DELETE', 'contacts/1'],
    ]
    const send = ([method, path]) => fetch('/api/admin/' + path, method === 'GET' ? {} : { method, headers: { 'content-type': 'application/json' }, body: '{}' })
    return (await Promise.all(calls.map(async call => [call.join(' '), (await send(call)).status]))).filter(([, status]) => status !== 401)
  })
  assert.deepEqual(refused, [])
  assert.equal(await page.evaluate(async () => {
    const value = await (await fetch('/api/content/home')).json()
    return 'author' in value || 'revision' in value
  }), false)
})

test('every walkthrough explains each part and fits a phone without 3D', async t => {
  const page = await visit(t, '/portfolio', 360, { reducedMotion: 'reduce', hasTouch: true, disableGL: true })
  const links = await page.locator('.pf-card').evaluateAll(nodes => nodes.map(link => link.href))
  assert.equal(links.length, 9)
  for (const link of links) {
    await page.goto(link)
    // A busy computer can take a moment to attach the scripts. A tap before that does nothing.
    await page.waitForFunction(() => window.useNuxtApp?.().isHydrating === false)
    const scene = page.locator('.architecture')
    const buttons = scene.locator('.stages button')
    assert.equal(await buttons.count(), 3)
    for (let stage = 0; stage < 3; stage++) {
      await buttons.nth(stage).tap()
      assert.equal(await buttons.nth(stage).getAttribute('aria-pressed'), 'true')
      assert.ok((await scene.locator('p.selected').innerText()).length > 40)
    }
    assert.equal(await scene.locator('.stills img').count(), 3)
    assert.equal(await scene.locator('canvas.ready').count(), 0)
    await checkWidth(page)
  }
})

test('a chosen part, filter or question keeps its colours under the mouse, others answer it, and no button has the raised border of the browser', async t => {
  const page = await visit(t, '/portfolio/rag-knowledge-assistant', 1280, { reducedMotion: 'reduce', disableGL: true })
  const colours = chosen => chosen.evaluate(n => { const s = getComputedStyle(n); return s.color + ' on ' + s.backgroundColor })
  const stays = async chosen => {
    await chosen.hover()
    const under = await colours(chosen)
    await page.mouse.move(0, 0)
    assert.equal(under, await colours(chosen))
    assert.deepEqual(await page.locator('button').evaluateAll(all => all.filter(n => getComputedStyle(n).borderStyle === 'outset').map(n => n.innerText)), [])
  }
  await page.waitForFunction(() => window.useNuxtApp?.().isHydrating === false)
  const part = page.locator('.stages button').nth(1)
  await part.click()
  assert.equal(await part.getAttribute('aria-pressed'), 'true')
  await stays(part)
  await page.goto(new URL('/portfolio?type=Backend', base).href)
  await stays(page.locator('.work nav [aria-current]'))
  await page.goto(new URL('/', base).href)
  await page.waitForFunction(() => window.useNuxtApp?.().isHydrating === false)
  await page.locator('.questions button').first().click()
  await stays(page.locator('.questions [aria-pressed=true]'))
  const other = page.locator('.switch [aria-pressed=false]'), before = await colours(other)
  await other.hover()
  assert.notEqual(await colours(other), before)
})

test('3D parts can be clicked and dragging a project model does not open it', async t => {
  const page = await visit(t, '/portfolio/azure-devops-mcp-server', 1000, { reducedMotion: 'reduce', world: 'on' })
  await page.mouse.move(500, 300)
  await page.locator('.architecture .model').scrollIntoViewIfNeeded()
  await page.locator('canvas.ready').waitFor({ timeout: 20000 })
  const label = page.locator('.architecture .tags span', { hasText: 'DevOps API' })
  await page.waitForTimeout(500)
  const box = await label.boundingBox()
  await page.mouse.click(box.x + box.width / 2, box.y + box.height + 45)
  await page.locator('.stages [aria-pressed=true]', { hasText: 'DevOps API' }).waitFor()
  await page.goto(new URL('/portfolio', page.url()).href)
  await page.mouse.move(500, 300)
  const model = page.locator('.pf-card .model-view.ready').first()
  await model.waitFor({ timeout: 20000 })
  const area = await model.boundingBox()
  await page.mouse.move(area.x + 150, area.y + 120)
  await page.mouse.down()
  await page.mouse.move(area.x + 260, area.y + 125, { steps: 5 })
  await page.mouse.up()
  await page.waitForTimeout(400)
  assert.equal(new URL(page.url()).pathname, '/portfolio')
  await model.click()
  await page.waitForURL('**/portfolio/*')
})

test('a model keeps its picture while the browser takes 3D away, and turns again when it returns', async t => {
  const page = await visit(t, '/contact', 1200, { world: 'on', init: canLose3D })
  const surface = await page.waitForSelector('.scene-view.ready canvas')
  const picture = () => surface.evaluate(canvas => {
    const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height)
    let sum = 0, painted = 0
    for (let i = 3; i < data.length; i += 4) if (data[i]) { painted++; sum = (sum * 31 + data[i - 1] + data[i - 2] * 3 + data[i - 3] * 7) % 1000003 }
    return { painted, sum }
  })
  const box = await surface.boundingBox()
  const pull = async by => {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width / 2 + by, box.y + box.height / 2, { steps: 6 })
    await page.mouse.up()
    await page.waitForTimeout(700)
  }
  await page.waitForFunction(canvas => canvas.width > 300, surface)
  await pull(60)
  await page.evaluate(() => take3D(true))
  const before = await picture()
  assert.ok(before.painted > 10000)
  await pull(-120)
  assert.deepEqual(await picture(), before)
  await page.evaluate(() => take3D(false))
  await pull(-60)
  const after = await picture()
  assert.ok(after.painted > 10000 && after.sum !== before.sum)
})

test('the retrieval example shows its evidence and declines unrelated questions', async t => {
  const page = await visit(t, '/portfolio/rag-knowledge-assistant', 390, { disableGL: true })
  const lab = page.locator('.lab')
  await lab.getByLabel('Ask the sample guide').fill('undo release')
  await page.keyboard.press('Enter')
  assert.match(await lab.locator('.best').innerText(), /Rollback[\s\S]*undo, release/)
  await lab.getByRole('button', { name: 'What is the weather?' }).click()
  assert.match(await lab.locator('[role=status]').innerText(), /No passage matches/)
  assert.equal(await lab.locator('.best').count(), 0)
  await checkWidth(page)
})

test('walkthrough content remains available without client scripts', async t => {
  const page = await visit(t, '/portfolio/rag-knowledge-assistant', 320, { javaScriptEnabled: false })
  assert.equal(await page.locator('.architecture .details p:visible').count(), 3)
  assert.equal(await page.locator('.architecture button:visible').count(), 0)
  await checkWidth(page)
})

test('the example request reaches DevOps, returns, and restarts', async t => {
  const page = await visit(t, '/portfolio/azure-devops-mcp-server', 1280)
  const next = page.locator('.advance .next')
  const prev = page.getByRole('button', { name: 'Back one step' })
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
  assert.match(await page.locator('.readout').innerText(), /step 1 of 5/)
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
  await page.locator('.who h1').waitFor()
  assert.equal(await menu.locator('.current').getAttribute('aria-current'),'page')
})

test('homepage styles stay on the homepage', async t => {
  const page = await visit(t, '/portfolio/azure-devops-mcp-server', 1280)
  assert.notEqual(await page.locator('.architecture .trace').evaluate(node => getComputedStyle(node).position), 'fixed')
})

test('skill layers and their list stay in step, and every skill is plain text', async t => {
  const page = await visit(t, '/about', 1200)
  const names = await page.evaluate(async () => (await (await fetch('/api/content/skills')).json()).map(skill => skill.name))
  const text = await page.locator('.groups').innerText()
  assert.deepEqual(names.filter(name => !text.includes(name)), [])
  const layer = page.locator('.groups li').nth(2)
  await layer.getByRole('button').click()
  assert.equal(await layer.getByRole('button').getAttribute('aria-pressed'), 'true')
  assert.equal(await page.locator('.groups .on').count(), 1)
  assert.equal(await page.locator('link[href*="bootstrap"]').count(), 0)
  await checkWidth(page)
})

test('a wrong address shows the address and ways back', async t => {
  const page = await visit(t, '/about', 390)
  const address = new URL('/no-such-page', page.url()).href
  const response = await page.request.get(address, { headers: { accept: 'text/html' } })
  assert.equal(response.status(), 404)
  const html = await response.text()
  assert.match(html, /<code[^>]*>\/no-such-page<\/code>/)
  assert.match(html, /noindex/)
  await page.goto(address)
  await page.getByRole('heading', { level: 1 }).waitFor()
  await checkWidth(page)
  await page.locator('main').getByRole('link', { name: 'Projects' }).click()
  await page.waitForURL('**/portfolio')
  await page.locator('.pf-card').first().waitFor()
})

test('every public page has a share picture that exists in a format all apps can show', async t => {
  const page = await visit(t, '/portfolio', 1366)
  const links = await page.locator('.pf-card').evaluateAll(nodes => nodes.map(link => new URL(link.href).pathname))
  for (const path of ['/', '/portfolio', '/about', '/contact', ...links]) {
    const html = await (await page.request.get(new URL(path, page.url()).href)).text()
    const picture = html.match(/<meta property="og:image" content="([^"]+)"/)?.[1]
    assert.ok(picture, path)
    const response = await page.request.get(new URL(new URL(picture).pathname, page.url()).href)
    assert.equal(response.status(), 200, picture)
    assert.match(response.headers()['content-type'], /image\/(png|jpeg)/, picture)
  }
})

test('a filter answers at once, even while the page data is slow, and the way back remembers it', async t => {
  const page = await visit(t, '/portfolio', 1280)
  await page.waitForFunction(() => document.querySelector('#__nuxt')?.__vue_app__?.$nuxt?.isHydrating === false)
  let release
  const held = new Promise(done => { release = done })
  await page.route('**/_payload.json*', async route => { await held; await route.continue() })
  await page.getByRole('navigation', { name: 'Filter projects' }).getByRole('link', { name: 'Backend' }).click()
  await page.waitForFunction(() => document.querySelectorAll('.pf-card').length === 2, null, { timeout: 1500 })
  assert.equal(await page.locator('nav [aria-current=true]').innerText(), 'Backend')
  release()
  await page.waitForURL('**/portfolio?type=Backend')
  assert.equal(await page.locator('.pf-card').count(), 2)
  await page.locator('.pf-card').first().click()
  await page.locator('.cs-back').waitFor()
  assert.equal(new URL(page.url()).search, '')
  assert.match(await page.locator('.cs-back').innerText(), /Backend projects/)
  await page.locator('.cs-back').click()
  await page.waitForURL('**/portfolio?type=Backend')
  await page.waitForFunction(() => document.querySelectorAll('.pf-card').length === 2)
})

test('the keyboard stays on a chosen filter, and a new page starts at its top', async t => {
  const page = await visit(t, '/portfolio', 1280, { disableGL: true })
  await page.waitForFunction(() => document.querySelector('#__nuxt')?.__vue_app__?.$nuxt?.isHydrating === false)
  const chosen = () => page.evaluate(() => document.activeElement.id || document.activeElement.textContent.trim())
  await page.getByRole('navigation', { name: 'Filter projects' }).getByRole('link', { name: 'Backend' }).press('Enter')
  await page.waitForURL('**/portfolio?type=Backend')
  await page.waitForTimeout(250)
  assert.equal(await chosen(), 'Backend')
  await page.locator('.pf-card').first().press('Enter')
  await page.locator('.cs-back').waitFor()
  await page.waitForTimeout(250)
  assert.equal(await chosen(), 'main')
})

test('still pictures have their colour before the scripts arrive, and phones get their own', async t => {
  for (const [width, file] of [[390, 'search-phone.webp'], [1366, 'search.webp']]) {
    const page = await visit(t, '/about', width, { world: 'off' })
    let release
    const wait = new Promise(done => { release = done })
    await page.route('**/_nuxt/**', async route => { if (/\.js$/.test(new URL(route.request().url()).pathname)) await wait; await route.fallback() })
    await page.goto(new URL('/', base).href, { waitUntil: 'commit' })
    const still = page.locator('#search .still')
    await still.scrollIntoViewIfNeeded()
    await page.locator('#search .still.tinted').waitFor()
    assert.equal(await still.locator('img').evaluate(img => img.currentSrc.split('/').pop()), file)
    assert.equal(await still.locator('i').evaluate(mark => getComputedStyle(mark).maskImage.match(/[^/]+webp/)[0]), file, 'the mark comes from the same file')
    // Pictures far below wait until the visitor comes near.
    assert.equal(await page.locator('#connect .still.tinted').count(), 0)
    release()
    await page.waitForFunction(() => document.querySelector('#__nuxt')?.__vue_app__?.$nuxt?.isHydrating === false)
    assert.equal(await page.locator('#search .still.tinted').count(), 1)
  }
})

test('a small scene shows its still picture until the first drawing is there', async t => {
  const page = await visit(t, '/contact', 1280, { world: 'on', init: () => new MutationObserver(() => {
    const scene = document.querySelector('.scene-view.ready'), canvas = scene?.querySelector('canvas')
    if (!canvas || window.first) return
    const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height)
    let filled = 0
    for (let i = 3; i < data.length; i += 4) if (data[i]) filled++
    window.first = { drawn: filled / (data.length / 4) > .15, placed: !!scene.querySelector('.tags span').style.transform }
  }).observe(document, { subtree: true, attributes: true, attributeFilter: ['class'] }) })
  await page.locator('.scene-view.ready').waitFor()
  assert.deepEqual(await page.evaluate(() => window.first), { drawn: true, placed: true })
})

test('every page but the first ends with ways to reach DK', async t => {
  const page = await visit(t, '/about', 390)
  const links = page.locator('.site-footer .onward a'), names = async () => (await links.allInnerTexts()).map(text => text.replace(/\W+$/, ''))
  assert.deepEqual((await names()).slice(0, 4), ['Contact', 'Resume', 'LinkedIn', 'GitHub'])
  assert.ok((await links.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().height))).every(height => height >= 44))
  await checkWidth(page)
  await links.first().click()
  await page.waitForURL('**/contact')
  await page.waitForFunction(() => document.querySelector('.site-footer .onward a')?.textContent.startsWith('Resume'))
  await page.goto(base.href)
  await page.locator('.site-footer').waitFor()
  assert.equal(await links.count(), 0)
})

test('every link that opens beside the page shows the same sign, and no other link does', async t => {
  const page = await visit(t, '/', 1366, { disableGL: true })
  for (const path of ['/', '/about', '/contact', '/portfolio/azure-devops-mcp-server']) {
    await page.goto(new URL(path, base).href, { waitUntil: 'load' })
    // The button in the header draws its arrow.
    const links = await page.locator('a[href]').evaluateAll(list => list.filter(link => link.getClientRects().length && !link.matches('.resume-link')).map(link => [link.textContent.trim(), link.target === '_blank', link.textContent.includes('↗')]))
    assert.ok(links.some(link => link[1]), path + ' has links that open beside it')
    assert.deepEqual(links.filter(([, beside, sign]) => beside !== sign), [], path)
  }
})

test('the sign-in page says why it did not work', async t => {
  for (const [end, text] of [['?error=account', /has no access/], ['?error=1', /did not finish/]]) {
    const page = await visit(t, '/admin/login' + end, 390)
    assert.match(await page.getByRole('alert').innerText(), text)
    await checkWidth(page)
  }
  const page = await visit(t, '/admin/login', 1280)
  assert.equal(await page.getByRole('alert').count(), 0)
})

test('only the public email address leaves the server', async t => {
  const page = await visit(t, '/contact', 1280)
  const { info } = await page.evaluate(async () => (await fetch('/api/content/personal')).json())
  assert.ok(info.contactEmail)
  assert.equal(info.email, '')
})

test('public pages never know who is signed in, and the admin asks for it', async t => {
  const page = await visit(t, '/about', 1280), asked = []
  page.on('request', request => { if (request.url().includes('/_auth/')) asked.push(request.url()) })
  for (const path of ['/', '/about', '/portfolio', '/portfolio/azure-devops-mcp-server', '/contact']) {
    assert.doesNotMatch(await (await page.request.get(new URL(path, page.url()).href)).text(), /nuxt-session|nuxt-auth/, path)
  }
  await page.reload({ waitUntil: 'networkidle' })
  assert.deepEqual([asked, await page.context().cookies()], [[], []])
  await page.goto(new URL('/admin/analytics', page.url()).href)
  assert.equal(new URL(page.url()).pathname, '/admin/login')
})

test('a message the server refuses says what to do', async t => {
  const page = await visit(t, '/contact', 1280, { disableGL: true })
  await page.waitForFunction(() => document.querySelector('#__nuxt')?.__vue_app__?.$nuxt?.isHydrating === false)
  await page.locator('#contact-name').fill('Test visitor')
  await page.locator('#contact-email').fill('visitor@example.invalid')
  await page.locator('#contact-message').fill('A local preview message for the contact form.')
  for (const [status, text] of [[400, /check every line/], [413, /too long/], [429, /wait a few minutes/]]) {
    await page.route('**/api/contact', route => route.fulfill({ status, json: {} }), { times: 1 })
    await page.locator('.send').click()
    await page.locator('.toast-item', { hasText: text }).waitFor()
    assert.equal(await page.locator('#contact-name').inputValue(), 'Test visitor')
  }
  // When the message cannot arrive, the visitor's own email app gets it.
  const { info } = await page.evaluate(async () => (await fetch('/api/content/personal')).json())
  for (const lost of [route => route.fulfill({ status: 503, json: {} }), route => route.abort()]) {
    await page.route('**/api/contact', lost, { times: 1 })
    await page.locator('.send').click()
    const link = page.getByRole('alert').filter({ hasText: 'has not arrived' }).getByRole('link')
    const mail = new URL(await link.getAttribute('href'))
    assert.equal(mail.pathname, info.contactEmail)
    assert.equal(mail.searchParams.get('subject'), 'Message from Test visitor')
    assert.equal(mail.searchParams.get('body'), 'A local preview message for the contact form.')
    assert.equal(await page.locator('#contact-message').inputValue(), 'A local preview message for the contact form.')
  }
  await page.route('**/api/contact', route => route.fulfill({ json: { success: true } }))
  await page.locator('.send').click()
  await page.locator('button.sent').waitFor()
  assert.equal(await page.locator('.lost').count(), 0)
})

test('short, guessed and former addresses lead to the right place', async t => {
  const page = await visit(t, '/about', 1280)
  const go = async path => {
    const response = await page.request.get(new URL(path, page.url()).href)
    return [response.status(), new URL(response.url()).pathname, response.headers()['content-type']]
  }
  for (const path of ['/projects', '/work']) assert.deepEqual((await go(path)).slice(0, 2), [200, '/portfolio'], path)
  assert.deepEqual((await go('/projects/online-exam-platform')).slice(0, 2), [200, '/portfolio/online-exam-platform'])
  const [status, current, type] = await go('/resume')
  assert.equal(status, 200)
  assert.match(type, /application\/pdf/)
  // The last one is an uploaded resume that was deleted since. People still have its address.
  for (const path of ['/cv', '/resume.pdf', '/assets/resume/DK_resume.pdf', '/assets/resume/DK_resume_fullstack.pdf', '/api/files/999999.pdf']) assert.deepEqual((await go(path)).slice(0, 2), [200, current], path)
})

test('capital letters in an address lead to the page', async t => {
  const page = await visit(t, '/about', 1280)
  const look = async (path, headers) => {
    const response = await page.request.get(new URL(path, page.url()).href, { maxRedirects: 0, headers })
    return [response.status(), response.headers().location]
  }
  assert.deepEqual(await look('/About'), [308, '/about'])
  assert.deepEqual(await look('/PORTFOLIO?type=AI'), [308, '/portfolio?type=AI'])
  assert.deepEqual(await look('/Portfolio/Online-Exam-Platform'), [308, '/portfolio/online-exam-platform'])
  assert.deepEqual(await look('/Resume'), [308, '/resume'])
  // Vercel hands a cached page to its function under an internal name and passes the typed address in a header.
  assert.deepEqual(await look('/about', { 'x-now-route-matches': '1=About&__isr_route=%2FAbout' }), [308, '/about'])
  assert.deepEqual(await look('/about', { 'x-now-route-matches': '1=x&__isr_route=%2F%2Fother.example%2FAbout' }), [200, undefined])
  assert.equal((await look('/portfolio?type=AI'))[0], 200)
})

test('every page opened counts once, and moving inside a page does not count', async t => {
  const page = await visit(t, '/contact', 1280, { disableGL: true, reducedMotion: 'reduce' })
  const views = [], from = []
  page.on('request', request => {
    if (!request.url().endsWith('/api/track')) return
    const body = JSON.parse(request.postData() ?? '{}')
    // The page before this test begins may report late.
    if (body.eventType === 'pageview' && body.path !== '/contact') { views.push([body.path, body.loadTimeMs]); from.push(body.referrer) }
  })
  const counted = async number => { for (let i = 0; i < 80 && views.length < number; i++) await page.waitForTimeout(100) }
  await page.goto(new URL('/', page.url()).href, { waitUntil: 'load' })
  await counted(1)
  await page.waitForTimeout(300)
  assert.deepEqual(views.map(view => view[0]), ['/'])
  assert.ok(views[0][1] > 0, 'the first view knows its load time')
  await page.evaluate(() => { location.hash = '#projects' })
  await page.waitForTimeout(200)
  await page.locator('.masthead nav a[href="/portfolio"]').click()
  await page.waitForURL('**/portfolio')
  await page.locator('a[href*="?type="]').first().click()
  await page.waitForFunction(() => location.search)
  await page.locator('.masthead nav a[href="/about"]').click()
  await page.waitForURL('**/about')
  await counted(3)
  await page.waitForTimeout(300)
  assert.deepEqual(views, [views[0], ['/portfolio', undefined], ['/about', undefined]])
  // Only the first view may name another site.
  assert.deepEqual(from.slice(1).map(address => address.replace(/^https?:\/\/[^/]+/, '')), ['/', '/portfolio'])
})

test('a page counts when someone sees it, not when the browser loads it out of sight', async t => {
  // Chrome loads a page in advance while its address is still being typed. Until the visitor comes it is hidden, like a tab in the background.
  const page = await visit(t, '/about', 1280, { disableGL: true, init: () => {
    let hidden = true
    window.counted = []
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden })
    window.show = shown => { hidden = !shown; document.dispatchEvent(new Event('visibilitychange')) }
    navigator.sendBeacon = (_, data) => { data.text().then(text => { const { eventType, path, loadTimeMs } = JSON.parse(text); window.counted.push([eventType, path, loadTimeMs]) }); return true }
  } })
  await page.waitForFunction(() => document.querySelector('#__nuxt')?.__vue_app__?.$nuxt?.isHydrating === false && document.readyState === 'complete')
  await page.waitForTimeout(600)
  assert.deepEqual(await page.evaluate(() => window.counted), [])
  for (const shown of [true, false, true]) { await page.evaluate(shown => window.show(shown), shown); await page.waitForTimeout(300) }
  // Nobody waited for it, so it has no loading time.
  assert.deepEqual(await page.evaluate(() => window.counted), [['pageview', '/about', null]])
})

test('a contact form sent before the scripts arrive goes out by itself, and early text stays', async t => {
  const page = await visit(t, '/contact#sent', 390, { disableGL: true })
  await page.getByText('Your message has arrived').waitFor()
  let release
  const wait = new Promise(done => { release = done }), sent = []
  await page.route('**/_nuxt/**', async route => { if (/\.js$/.test(new URL(route.request().url()).pathname)) await wait; await route.fallback() })
  await page.route('**/api/contact', route => { sent.push([route.request().method(), Object.fromEntries(new URLSearchParams(route.request().postData()))]); return route.fulfill({ status: 200, contentType: 'text/html', body: '<title>Received</title>' }) })
  const fill = async () => {
    await page.goto(new URL('/contact', base).href, { waitUntil: 'commit' })
    for (const [name, text] of [['name', 'Test Person'], ['email', 'test@example.invalid'], ['message', 'Hello from the browser test']]) await page.locator('#contact-' + name).fill(text)
  }
  await fill()
  assert.equal(await page.getByText('Your message has arrived').isVisible(), false)
  await page.locator('.contactform button[type=submit]').click()
  await page.waitForFunction(() => document.title === 'Received')
  assert.equal(sent.length, 1); assert.equal(sent[0][0], 'POST'); assert.equal(sent[0][1].message, 'Hello from the browser test')
  await fill()
  release()
  await page.waitForFunction(() => document.querySelector('#__nuxt')?.__vue_app__?.$nuxt?.isHydrating === false)
  await page.waitForTimeout(200)
  assert.deepEqual(await page.locator('#contact-name, #contact-email, #contact-message').evaluateAll(nodes => nodes.map(node => node.value)), ['Test Person', 'test@example.invalid', 'Hello from the browser test'])
})

test('after a form sent early, the thanks are in sight at once, below the picture of a phone, and stay', async t => {
  for (const [width, height] of [[390, 844], [320, 568], [1366, 768]]) {
    const page = await visit(t, '/about', width, { disableGL: true, viewport: { width, height } }), thanks = page.locator('#sent'), scripts = /\/_nuxt\/.*\.js/
    const inSight = () => thanks.evaluate(line => { const { left, top, bottom } = line.getBoundingClientRect(); return line.getClientRects().length > 0 && [top + 12, bottom - 12].every(y => document.elementFromPoint(left + 30, y) === line) })
    let arrive
    const wait = new Promise(done => { arrive = done })
    await page.route(scripts, async route => { await wait; await route.continue() })
    await page.goto(new URL('/contact#sent', base).href, { waitUntil: 'commit' })
    await page.locator('.send').waitFor()
    await page.waitForTimeout(300)
    assert.ok(await inSight(), width + ': at once')
    await page.mouse.move(width / 2, height - 200)
    await page.mouse.wheel(0, 24)
    await page.waitForTimeout(300)
    const before = await page.evaluate(() => Math.round(scrollY))
    arrive()
    await page.waitForFunction(() => document.querySelector('#__nuxt')?.__vue_app__?.$nuxt?.isHydrating === false)
    await page.waitForTimeout(500)
    assert.ok(await inSight(), width + ': also after a scroll and when the scripts are there')
    assert.equal(await page.evaluate(() => Math.round(scrollY)), before)
  }
})

test('a half-written message waits for the visitor, takes a question along, and is gone once it is sent', async t => {
  const page = await visit(t, '/contact', 390, { disableGL: true }), fields = page.locator('#contact-name, #contact-email, #contact-message')
  const ready = () => page.waitForFunction(() => document.querySelector('#__nuxt')?.__vue_app__?.$nuxt?.isHydrating === false)
  const holds = (...texts) => page.waitForFunction(texts => { const now = [...document.querySelectorAll('#contact-name, #contact-email, #contact-message')].map(field => field.value); return texts.every((text, i) => now[i] === text) }, texts, { timeout: 5000 })
  const go = async path => { await page.locator(`nav a[href="${path}"]`).filter({ visible: true }).first().click(); await page.waitForURL('**' + path) }
  await ready()
  for (const [i, text] of ['Test Person', 'test@example.invalid', 'I saw your projects.'].entries()) await fields.nth(i).fill(text)
  // The bar at the bottom of a phone hides while a field is in use.
  await page.locator('h1').click()
  await go('/portfolio')
  await go('/contact')
  await holds('Test Person', 'test@example.invalid', 'I saw your projects.')
  await page.reload()
  await ready()
  await holds('Test Person', 'test@example.invalid', 'I saw your projects.')
  // A question that the assistant hands over comes below it, and only once.
  await go('/')
  for (let round = 0; round < 2; round++) {
    await page.locator('#ask').fill('Are you free in zebra month?')
    await page.locator('#ai .request button').click()
    await page.getByRole('button', { name: 'Send this question to me instead' }).click()
    await page.waitForURL('**/contact')
    await holds('Test Person', 'test@example.invalid', 'I saw your projects.\n\nAre you free in zebra month?')
    if (!round) { await page.goBack(); await page.locator('#ask').waitFor() }
  }
  await page.route('**/api/contact', route => route.fulfill({ json: { success: true } }))
  await page.locator('.contactform .send').click()
  await page.getByText('Message sent').waitFor()
  await holds('', '', '')
  await page.reload()
  await ready()
  await page.waitForTimeout(300)
  await holds('', '', '')
})

test('a page opens again where the reader was, also with a section in the address or after a rest in the background', async t => {
  const page = await visit(t, '/portfolio/azure-devops-mcp-server', 1280, { disableGL: true }), place = () => page.evaluate(() => Math.round(scrollY))
  const settled = async () => { await page.waitForFunction(() => document.querySelector('#__nuxt')?.__vue_app__?.$nuxt?.isHydrating === false); await page.waitForTimeout(700) }
  await settled()
  await page.locator('.study-jumps a[href="#challenge"]').click()
  await page.waitForTimeout(1200)
  await page.evaluate(() => scrollBy({ top: 260, behavior: 'instant' }))
  await page.waitForTimeout(300)
  const left = await place()
  await page.reload()
  await settled()
  assert.equal(await place(), left, 'after a reload')
  await page.goto(new URL('/robots.txt', base).href)
  await page.goBack()
  await settled()
  assert.equal(await place(), left, 'after Back')

  // A phone closes a resting tab without a word. Then only the browser can put the page back, if this rule and the headers let it.
  await page.locator('.masthead nav a[href="/about"]').first().click()
  await page.waitForURL('**/about')
  await settled()
  const rule = hidden => page.evaluate(hidden => { Object.defineProperty(document, 'hidden', { configurable: true, value: hidden }); document.dispatchEvent(new Event('visibilitychange')); return history.scrollRestoration }, hidden)
  assert.equal(await page.evaluate(() => history.scrollRestoration), 'manual')
  assert.equal(await rule(true), 'auto')
  assert.equal(await rule(false), 'manual')
  const policy = async path => (await page.request.get(new URL(path, base).href)).headers()['cross-origin-opener-policy']
  for (const path of ['/', '/about', '/portfolio', '/portfolio/azure-devops-mcp-server', '/contact']) assert.equal(await policy(path), undefined, path + ': Chrome forgets the place of a page with this header')
  assert.equal(await policy('/admin/login'), 'same-origin')
})

test('a slow page change shows at once where it goes, and a fast one without a line', async t => {
  const page = await visit(t, '/portfolio', 390, { disableGL: true }), nav = page.getByRole('navigation', { name: 'Main navigation' })
  await page.waitForFunction(() => document.querySelector('#__nuxt')?.__vue_app__?.$nuxt?.isHydrating === false)
  const marked = () => nav.locator('.current').innerText(), line = () => page.evaluate(() => document.documentElement.classList.contains('loading'))
  await page.evaluate(() => { window.lines = 0; new MutationObserver(() => { if (document.documentElement.classList.contains('loading')) window.lines++ }).observe(document.documentElement, { attributeFilter: ['class'] }) })
  await page.locator('a[href*="?type="]').first().click()
  await page.waitForTimeout(500)
  assert.equal(await page.evaluate(() => window.lines), 0, 'the filter needs no line')
  let arrive
  const wait = new Promise(done => { arrive = done }), slow = /\/_nuxt\/|\/api\/content\//
  await page.route(slow, async route => { await wait; await route.fallback() })
  await nav.getByRole('link', { name: 'About' }).click()
  assert.equal((await marked()).trim(), 'About')
  await page.waitForTimeout(500)
  assert.equal(new URL(page.url()).pathname, '/portfolio')
  assert.ok(await line())
  arrive()
  await page.waitForURL('**/about')
  await page.waitForTimeout(500)
  assert.equal(await line(), false)
  assert.equal((await marked()).trim(), 'About')
})

test('without a connection the visitor keeps the page, and pages that were open before open again complete', async t => {
  const page = await visit(t, '/', 390, { disableGL: true, hasTouch: true }), nav = page.getByRole('navigation', { name: 'Main navigation' }), web = page.context()
  await page.waitForFunction(() => document.querySelector('#__nuxt')?.__vue_app__?.$nuxt?.isHydrating === false)
  const words = () => page.locator('main').innerText(), at = () => new URL(page.url()).pathname, note = page.locator('.toast-item', { hasText: 'no internet connection' })
  const go = async (name, part) => { await nav.getByRole('link', { name }).tap(); await page.locator(part).waitFor() }
  const home = await words()
  await go('Projects', '.work')
  const projects = await page.locator('.pf-card').count()
  await web.setOffline(true)
  await go('Home', '.journey')
  assert.equal(await words(), home)
  await go('Projects', '.work')
  assert.equal(await page.locator('.pf-card').count(), projects)
  // These were not open before. The page stays, and one note says why.
  for (const name of ['About', 'Contact']) await nav.getByRole('link', { name }).tap()
  await page.locator('.pf-card').first().click()
  await note.last().waitFor()
  await page.waitForTimeout(700)
  assert.equal(await note.count(), 1)
  assert.equal(at(), '/portfolio')
  assert.equal((await nav.locator('.current').innerText()).trim(), 'Projects')
  assert.equal(await page.evaluate(() => document.documentElement.classList.contains('loading')), false)
  // With the connection everything opens again, with its styles.
  await web.setOffline(false)
  await go('About', '.about-page')
  await page.waitForLoadState('networkidle')
  assert.notEqual(await page.locator('.layers, .skills, main ul').first().evaluate(list => getComputedStyle(list).listStyleType), 'disc')
  assert.ok((await words()).length > 1500)
})

test('content that is missing after a page change is said, not left out', async t => {
  const page = await visit(t, '/contact', 1280, { disableGL: true }), nav = page.getByRole('navigation', { name: 'Main navigation' })
  await page.waitForFunction(() => document.querySelector('#__nuxt')?.__vue_app__?.$nuxt?.isHydrating === false)
  const failing = /_payload\.json|\/api\/(content|projects)/
  await page.route(failing, route => route.fulfill({ status: 503, json: {} }))
  await nav.getByRole('link', { name: 'About' }).click()
  await page.getByText('The server could not answer').waitFor()
  assert.equal(new URL(page.url()).pathname, '/about')
  await page.unroute(failing)
  await page.getByRole('link', { name: 'Try again' }).click()
  await page.getByRole('heading', { level: 1, name: 'Kannan' }).waitFor()
})

test('in the window of an app, a press on Resume that seems to do nothing is explained', async t => {
  const phone = 'Mozilla/5.0 (Linux; Android 14; Pixel 7 Build/UQ1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/130.0.0.0 Mobile Safari/537.36'
  const press = async page => {
    await page.waitForFunction(() => document.querySelector('#__nuxt')?.__vue_app__?.$nuxt?.isHydrating === false)
    // As in such a window: the link leads nowhere.
    await page.evaluate(() => document.addEventListener('click', event => { if (event.target.closest('a')) event.preventDefault() }))
    await page.locator('header a[href*="resume" i]:visible').first().click()
    await page.waitForTimeout(1900)
    return page.locator('.toast-item', { hasText: 'open this page in your browser' }).count()
  }
  assert.equal(await press(await visit(t, '/about', 390, { disableGL: true, userAgent: phone })), 1)
  assert.equal(await press(await visit(t, '/about', 390, { disableGL: true, userAgent: phone.replace('; wv', '').replace('Version/4.0 ', '') })), 0)
})

test('the pictures of a case study have their place before they arrive, and are shown whole', async t => {
  const page = await visit(t, '/portfolio', 390, { disableGL: true }), pictures = page.locator('.gallery img')
  const shape = () => pictures.evaluateAll(list => list.map(picture => +(picture.clientWidth / picture.clientHeight).toFixed(1)))
  await page.route(/_ipx|_vercel\/image/, route => route.abort())
  await page.goto(new URL('/portfolio/multi-vendor-ecommerce', base).href)
  assert.deepEqual(await shape(), [2.2, 2.2])
  const load = async () => {
    await page.reload()
    await pictures.last().scrollIntoViewIfNeeded()
    await page.waitForFunction(() => [...document.querySelectorAll('.gallery img')].every(picture => picture.naturalWidth))
  }
  await page.unroute(/_ipx|_vercel\/image/)
  await load()
  assert.deepEqual(await shape(), [2.2, 2.2])
  assert.deepEqual(await pictures.evaluateAll(list => list.map(picture => +(picture.naturalWidth / picture.naturalHeight).toFixed(1))), [2.2, 2.2], 'nothing is cut off')
  await page.route(/_ipx|_vercel\/image/, route => route.fulfill({ path: 'public/img/light.jpg' }))
  await load()
  assert.deepEqual(await shape(), [.7, .7], 'an upright picture gets its own shape')
})

test('browsers from spring 2022 on can read the styles and scripts, and the browser paints its own parts dark', async t => {
  const read = async path => (await fetch(new URL(path, base))).text()
  const names = text => [...text.matchAll(/[\w-]{8}\.(?:js|css)|[\w-]+\.[\w-]{8}\.css/g)].map(found => found[0]), files = new Map(), html = await read('/')
  assert.doesNotMatch(html, /importmap/)
  for (const queue = names(html); queue.length;) {
    const name = queue.pop()
    if (files.has(name)) continue
    files.set(name, await read('/_nuxt/' + name))
    queue.push(...names(files.get(name)))
  }
  const styles = [...files].filter(([name]) => name.endsWith('.css')), scripts = [...files].filter(([name]) => name.endsWith('.js'))
  assert.ok(styles.length > 5 && scripts.length > 20, styles.length + ' styles, ' + scripts.length + ' scripts')
  for (const [name, text] of styles) assert.doesNotMatch(text, /[{;}]\s*&|color-mix\(/, name)
  for (const [name, text] of scripts) assert.doesNotMatch(text, /\bstatic\s*\{|URL\.canParse/, name)
  const page = await visit(t, '/contact', 1366, { disableGL: true })
  const text = part => page.locator(part).evaluate(item => { const probe = item.appendChild(document.createElement('i')); probe.style.color = 'CanvasText'; const { color } = getComputedStyle(probe); probe.remove(); return color })
  assert.equal(await text('body'), 'rgb(255, 255, 255)')
  assert.equal(await text('.contactform'), 'rgb(0, 0, 0)', 'fields on the light card stay light')
  await page.goto(new URL('/admin/login', base).href)
  assert.equal(await text('body'), 'rgb(0, 0, 0)', 'the admin is light')
})

test('very wide, tall and narrow windows keep one left edge, the footer at the bottom and whole words', async t => {
  const page = await visit(t, '/portfolio/rag-knowledge-assistant', 1920, { disableGL: true })
  const left = part => page.locator(part).first().evaluate(item => Math.round(item.getBoundingClientRect().left))
  const edge = await left('.masthead .wordmark')
  for (const part of ['.cs-back', '.cs-next__link .model-view']) assert.ok(Math.abs(await left(part) - edge) <= 2, part + ' starts below the logo')
  await page.setViewportSize({ width: 1280, height: 2400 })
  await page.goto(new URL('/contact', page.url()).href, { waitUntil: 'load' })
  const gap = await page.locator('footer').last().evaluate(footer => Math.round(innerHeight - footer.getBoundingClientRect().bottom))
  assert.ok(Math.abs(gap) <= 1, 'below the footer: ' + gap)
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto(new URL('/portfolio/rag-knowledge-assistant', page.url()).href, { waitUntil: 'load' })
  assert.deepEqual(await page.locator('.stages button').evaluateAll(list => list.filter(button => button.scrollWidth > button.clientWidth || button.offsetHeight > 60).map(button => button.textContent)), [])
  // A title such as "Multi-vendor E-commerce Platform" ends no line after a hyphen.
  await page.goto(new URL('/portfolio', page.url()).href, { waitUntil: 'load' })
  for (const width of [320, 390, 768, 1280, 1366, 1920]) {
    await page.setViewportSize({ width, height: 800 })
    assert.deepEqual(await page.locator('.pf-card h2').evaluateAll(list => list.filter(title => {
      const texts = document.createTreeWalker(title, NodeFilter.SHOW_TEXT)
      for (let text; (text = texts.nextNode());) for (const { index } of text.data.matchAll(/-(?=\S)/g)) {
        const top = i => { const letter = document.createRange(); letter.setStart(text, i); letter.setEnd(text, i + 1); return letter.getBoundingClientRect().top }
        if (Math.abs(top(index) - top(index + 1)) > 4) return true
      }
    }).map(title => title.textContent)), [], width + ' px wide')
  }
})

test('the year comes from the server, also when the clock of the visitor is ahead', async t => {
  // A page made just before New Year and opened just after it. visit() fails when both write different words.
  const page = await visit(t, '/', 1280, { disableGL: true, init: () => {
    const Real = Date, ahead = 370 * 864e5
    window.Date = class extends Real {
      constructor(...parts) { if (parts.length) super(...parts); else super(Real.now() + ahead) }
      static now() { return Real.now() + ahead }
    }
  } })
  await page.waitForFunction(() => window.useNuxtApp?.().isHydrating === false)
  assert.ok((await page.locator('.site-footer').innerText()).includes(new Date(Date.now() + 330 * 6e4).toISOString().slice(0, 4)))
})

test('printed pages are plain text on white, without controls', async t => {
  for (const [path, keeps] of [['/about', /Backend\n[\s\S]*Present[\s\S]*TransPerfect/], ['/portfolio/online-exam-platform', /The challenge[\s\S]*Outcome/], ['/', /Dhamodhara Kannan[\s\S]*Online Exam Platform/]]) {
    const page = await visit(t, path, 760)
    await page.emulateMedia({ media: 'print' })
    assert.match(await page.locator('main').innerText(), keeps, path)
    assert.deepEqual(await page.evaluate(() => {
      const shown = node => node.checkVisibility()
      const pale = [...document.querySelectorAll('main :is(h1, h2, h3, p, li, dt, dd)')].filter(shown).filter(node => getComputedStyle(node).color !== 'rgb(22, 33, 31)')
      return { pale: pale.length, extra: [...document.querySelectorAll('.masthead, canvas, .still, form')].filter(shown).length }
    }), { pale: 0, extra: 0 }, path)
    const edges = await page.locator('main :is(h1, h2)').evaluateAll(list => list.filter(title => title.checkVisibility()).map(title => Math.round(title.getBoundingClientRect().left)))
    assert.equal(new Set(edges).size, 1, `${path} has one left edge on paper: ${edges}`)
    assert.deepEqual(await page.locator('main a[href^="/"]').evaluateAll(list => list.filter(link => link.checkVisibility()).map(link => link.textContent.trim())), [], path + ' has no links that lead nowhere on paper')
    if (!path.startsWith('/portfolio')) assert.match(await page.locator('main').innerText(), /\S+@\S+\.\S+/, path + ' says how to write to DK')
    await checkWidth(page)
  }
})

test('the contact form has a field that only robots can find', async t => {
  const page = await visit(t, '/contact', 1280)
  const trap = page.locator('#contact-website')
  assert.equal(await trap.getAttribute('tabindex'), '-1')
  assert.equal(await page.getByRole('textbox', { name: 'Leave this empty' }).count(), 0)
  assert.equal(Math.round((await page.locator('.trap').boundingBox()).width), 1)
  let body
  await page.route('**/api/contact', route => { body = route.request().postDataJSON(); return route.fulfill({ json: { success: true } }) })
  await page.locator('#contact-name').fill('Test visitor')
  await page.locator('#contact-email').fill('visitor@example.invalid')
  await page.locator('#contact-message').fill('A local preview message for the contact form.')
  await page.locator('.send').click()
  await page.locator('button.sent').waitFor()
  assert.equal(body.website, '')
})

/** What the translator of Chrome does: every piece of text becomes an element, also text that comes later. */
const translate = page => page.evaluate(() => {
  const swap = text => {
    if (!/\p{L}/u.test(text.data) || text.parentElement?.closest('script, style, svg, font, [translate=no]')) return
    const font = document.createElement('font')
    font.textContent = text.data
    text.replaceWith(font)
  }
  const walk = root => {
    if (root.nodeType === 3) return swap(root)
    const texts = [], walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) texts.push(walker.currentNode)
    texts.forEach(swap)
  }
  walk(document.body)
  new MutationObserver(list => list.forEach(change => change.addedNodes.forEach(node => node.isConnected && walk(node)))).observe(document.body, { childList: true, subtree: true })
})
test('texts still change after the browser has translated the page', async t => {
  const page = await visit(t, '/', 1280, { disableGL: true, reducedMotion: 'reduce' })
  const open = async path => {
    await page.goto(new URL(path, page.url()).href, { waitUntil: 'load' })
    await page.waitForFunction(() => document.querySelector('#__nuxt')?.__vue_app__?.$nuxt?.isHydrating === false)
    await translate(page)
  }
  await open('/')
  assert.equal(await page.locator(':is(h1, .tools, .skills dd) font').count(), 0, 'names and technologies stay as they are')
  const ask = async text => { await page.locator('#ask').fill(text); await page.locator('#ask').press('Enter') }
  await ask('Do you know Kafka?')
  await page.locator('.onward button', { hasText: 'Ask me yourself' }).waitFor()
  await ask('What is your resume?')
  await page.locator('.onward a', { hasText: 'Open the resume' }).waitFor()
  await ask('zzz qqq')
  await page.locator('.onward button', { hasText: 'Send this question to me instead' }).waitFor()
  const scene = page.locator('.stop:has(.walk)').first()
  if (await scene.count()) {
    const event = scene.locator('.walk p span'), before = await event.innerText()
    await scene.getByRole('button', { name: 'Next step' }).click()
    await page.waitForFunction(([node, text]) => node.innerText !== text, [await event.elementHandle(), before])
  }
  await open('/portfolio/rag-knowledge-assistant')
  const reply = page.locator('.lab .reply'), first = await reply.innerText()
  await page.locator('.lab .tries button').first().click()
  await page.waitForFunction(([node, text]) => node.innerText !== text && !node.innerText.startsWith(text.slice(0, 20)), [await reply.elementHandle(), first])
  await open('/contact')
  await page.locator('#contact-name').fill('Test visitor')
  await page.locator('#contact-email').fill('visitor@example.invalid')
  await page.locator('#contact-message').fill('A local preview message for the contact form.')
  await page.route('**/api/contact', route => route.fulfill({ json: { success: true } }))
  await page.locator('.send').click()
  await page.locator('.send', { hasText: 'Message sent' }).waitFor()
})

test('icons and the install file use the published colours', async t => {
  const page = await visit(t, '/about', 1280)
  const get = async path => { const response = await page.request.get(new URL(path, page.url()).href); assert.equal(response.status(), 200, path); return response }
  const { theme } = await (await get('/api/content/home')).json()
  const manifest = await (await get('/site.webmanifest')).json()
  assert.equal(manifest.theme_color, theme.background)
  assert.equal(await page.locator('meta[name=theme-color]').getAttribute('content'), theme.background)
  assert.match(await (await get('/favicon.svg')).text(), new RegExp(theme.accent))
  const ico = await (await get('/favicon.ico')).body()
  assert.deepEqual([...ico.subarray(0, 8)], [0, 0, 1, 0, 2, 0, 32, 32])
  for (const icon of [...manifest.icons, { src: '/apple-touch-icon.png', sizes: '180x180' }]) {
    const seen = await page.evaluate(async ({ src, accent }) => {
      const picture = await createImageBitmap(await (await fetch(src)).blob()), canvas = new OffscreenCanvas(picture.width, picture.height), pen = canvas.getContext('2d')
      pen.drawImage(picture, 0, 0)
      const { data } = pen.getImageData(0, 0, picture.width, picture.height), want = [1, 3, 5].map(at => parseInt(accent.slice(at, at + 2), 16))
      let hits = 0
      for (let i = 0; i < data.length; i += 4) if (want.every((value, n) => Math.abs(data[i + n] - value) < 3)) hits++
      return { size: picture.width + 'x' + picture.height, accent: hits > 200 }
    }, { src: icon.src, accent: theme.accent })
    assert.deepEqual(seen, { size: icon.sizes, accent: true }, icon.src)
  }
})

test('search results get one job title, whole sentences and the current employer', async t => {
  const page = await visit(t, '/portfolio', 1280)
  const links = await page.locator('.pf-card').evaluateAll(nodes => nodes.map(link => new URL(link.href).pathname))
  const titles = new Set()
  for (const path of ['/', '/portfolio', '/about', '/contact', ...links]) {
    const html = await (await page.request.get(new URL(path, page.url()).href)).text()
    const title = html.match(/<title>([^<]+)</)[1].replaceAll('&amp;', '&'), description = html.match(/<meta name="description" content="([^"]+)"/)[1]
    titles.add(title)
    assert.match(title, /Dhamodhara Kannan \(DK\)/)
    assert.ok(title.length <= 65, title)
    assert.ok(description.length <= 160 && description.length >= 60, description)
    assert.match(description, /[.!?…]$/)
    assert.doesNotMatch(html.replace(/<(script|main)[\s\S]*?<\/\1>/g, ''), /Full Stack Engineer/)
  }
  assert.equal(titles.size, 4 + links.length)
  const data = await page.request.get(new URL('/', page.url()).href).then(response => response.text())
  const person = [...data.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map(match => JSON.parse(match[1])).find(item => item['@type'] === 'Person')
  assert.equal(person.jobTitle, 'Full-Stack Software Engineer')
  assert.ok(person.worksFor.name && !person.worksFor.name.includes(','))
})

test('work history reads as points and projects name an employer, never another client', async t => {
  const page = await visit(t, '/about', 1280)
  assert.ok(await page.locator('.path .points li').count() >= 4)
  assert.ok((await page.locator('.path .points li').allInnerTexts()).every(text => /^[A-Z][\s\S]*\.$/.test(text)))
  const answers = await page.evaluate(async () => {
    const list = await (await fetch('/api/projects')).json()
    return [...list, ...await Promise.all(list.map(async ({ slug }) => (await fetch('/api/projects/' + slug)).json()))]
  })
  assert.ok(answers.every(project => !('client' in project)))
  const jobs = await page.evaluate(async () => (await (await fetch('/api/content/experience')).json()).map(entry => entry.company).join('|'))
  assert.ok(answers.some(project => project.employer))
  assert.ok(answers.every(project => jobs.includes(project.employer)))
})

test('an empty line typed in the admin starts a new paragraph on the page', async t => {
  for (const [path, place] of [['/', '#search .panel > p'], ['/about', '.bio'], ['/portfolio/online-exam-platform', '#approach p']]) {
    const page = await visit(t, path, 390, { disableGL: true })
    const [one, two] = await page.locator(place).first().evaluate(node => ['First.', 'First.\n\nSecond.'].map(text => { node.textContent = text; return node.offsetHeight }))
    assert.ok(Math.abs(two - 3 * one) <= 2, `${path}: ${one} px, then ${two} px`)
  }
})

test('nothing jumps while a page arrives piece by piece', async t => {
  // Hands on every answer of the site, but pages in 16 pieces, as on a slow connection. The browser draws each half-read state.
  const slow = createServer(async (request, response) => {
    try {
      const answer = await fetch(new URL(request.url, base), { headers: { accept: request.headers.accept ?? '*/*' } })
      const type = answer.headers.get('content-type') ?? '', body = Buffer.from(await answer.arrayBuffer())
      response.writeHead(answer.status, { 'content-type': type })
      if (!type.includes('text/html')) return response.end(body)
      const start = body.indexOf('<body'), end = body.indexOf('__NUXT_DATA__'), size = Math.ceil((end - start) / 16)
      response.write(body.subarray(0, start))
      for (let at = start; at < end; at += size) {
        response.write(body.subarray(at, Math.min(at + size, end)))
        await new Promise(done => setTimeout(done, 35))
      }
      response.end(body.subarray(end))
    } catch { response.destroy() }
  })
  await new Promise(done => slow.listen(0, '127.0.0.1', done))
  t.after(() => { slow.closeAllConnections(); slow.close() })
  const origin = 'http://127.0.0.1:' + slow.address().port
  const page = await visit(t, '/about', 390, { world: 'off' })
  await page.route(origin + '/**', route => route.request().method() === 'POST' ? route.fulfill({ status: 204 }) : route.continue())
  await page.addInitScript(() => {
    localStorage.setItem('dk-3d', 'off')
    window.jumps = []
    new PerformanceObserver(list => { for (const jump of list.getEntries()) window.jumps.push(jump.value) }).observe({ type: 'layout-shift', buffered: true })
  })
  const paths = ['/', '/portfolio', '/portfolio/azure-devops-mcp-server', '/about', '/contact', '/no-such-page']
  for (const [width, height, some] of [[390, 664, paths], [844, 390, paths], [1366, 768, paths], [1920, 1400, ['/contact', '/no-such-page']]]) {
    await page.setViewportSize({ width, height })
    for (const path of some) {
      await page.goto(origin + path)
      await page.waitForFunction(() => document.querySelector('#__nuxt')?.__vue_app__?.$nuxt?.isHydrating === false)
      await page.waitForTimeout(300)
      const sum = await page.evaluate(() => window.jumps.reduce((all, jump) => all + jump, 0))
      // Browsers call 0.1 the limit of a calm page.
      assert.ok(sum < .07, `${path} at ${width} x ${height}: ${sum.toFixed(3)}`)
    }
  }
})

test('Back shows the page at its old place at once', async t => {
  const page = await visit(t, '/portfolio', 1280)
  await page.waitForLoadState('networkidle')
  const left = await page.evaluate(() => { scrollTo({ top: 300, behavior: 'instant' }); document.querySelectorAll('.pf-card')[3].click(); return Math.round(scrollY) })
  assert.ok(left > 100)
  await page.waitForURL(/portfolio\/[a-z]/)
  await page.locator('.study-jumps').waitFor()
  await page.evaluate(() => scrollTo({ top: 700, behavior: 'instant' }))
  await page.evaluate(() => {
    window.seen = new Set()
    const watch = () => { window.seen.add(Math.round(scrollY)); requestAnimationFrame(watch) }
    watch()
    history.back()
  })
  await page.waitForURL(/portfolio$/)
  await page.waitForFunction(left => Math.round(scrollY) === left, left)
  // A glide passes through many positions. Loading content may move the page once or twice.
  assert.ok(await page.evaluate(() => window.seen.size) <= 5, 'the page glided instead')
})

test('files and the resume link also answer requests that ask only for the headers', async t => {
  const page = await visit(t, '/contact', 1280)
  for (const path of ['/resume', '/favicon.ico', '/favicon.svg', '/apple-touch-icon.png', '/icon-192.png', '/icon-512.png', '/site.webmanifest', '/img/share/home.jpg', '/sitemap.xml', '/robots.txt']) {
    const response = await page.request.head(new URL(path, page.url()).href)
    assert.equal(response.status(), 200, path)
    if (path === '/resume') assert.match(response.headers()['content-type'], /pdf/)
  }
})
