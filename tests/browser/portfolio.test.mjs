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
    await page.getByRole('status').getByText('Thank you, Test visitor. I will reply to visitor@example.invalid.').waitFor()
    assert.equal(await name.inputValue(), '')
    await checkWidth(page)
  })
}

test('private revision history requires authentication', async t => {
  const page = await visit(t, '/', 1024)
  const refused = await page.evaluate(async () => {
    const calls = [
      ['GET', 'home'], ['GET', 'projects'], ['GET', 'contacts'], ['GET', 'media'], ['GET', 'files'], ['GET', 'entries/skills'],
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
  for (const path of ['/cv', '/assets/resume/DK_resume.pdf', '/assets/resume/DK_resume_fullstack.pdf']) assert.deepEqual((await go(path)).slice(0, 2), [200, current], path)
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
    await checkWidth(page)
  }
})

test('the contact form has a field that only robots can find', async t => {
  const page = await visit(t, '/contact', 1280)
  const trap = page.locator('#contact-website')
  assert.equal(await trap.getAttribute('tabindex'), '-1')
  assert.equal(await page.getByRole('textbox', { name: 'Leave this empty' }).count(), 0)
  assert.ok((await page.locator('.trap').boundingBox()).width <= 1)
  let body
  await page.route('**/api/contact', route => { body = route.request().postDataJSON(); return route.fulfill({ json: { success: true } }) })
  await page.locator('#contact-name').fill('Test visitor')
  await page.locator('#contact-email').fill('visitor@example.invalid')
  await page.locator('#contact-message').fill('A local preview message for the contact form.')
  await page.locator('.send').click()
  await page.locator('button.sent').waitFor()
  assert.equal(body.website, '')
})
