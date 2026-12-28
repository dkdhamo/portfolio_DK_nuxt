// Makes the pictures shown when a link is shared: one for the homepage, Projects, About, Contact and each project.
// Run it after adding a project or changing a model, against the development server:
//   npm run dev:local      then      node scripts/share.mjs http://localhost:3000
// The pictures use the colours of the theme that is saved there.
// Then choose the picture as the project's cover in Admin > Projects.
import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import sharp from 'sharp'

const base = process.argv[2] ?? 'http://localhost:3000'
const out = process.argv[3] ?? 'public/img/share/'
await mkdir(out, { recursive: true })
const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
  args: ['--enable-gpu', '--ignore-gpu-blocklist'],
})
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
await page.goto(base + '/contact', { waitUntil: 'load' })
await page.evaluate(() => document.fonts.ready)
const projects = await (await page.request.get(base + '/api/projects')).json()

async function card({ title, line, small, slug, type, presentation, picture, photo, sky }) {
  await page.evaluate(async card => {
    const [{ createView }, { modelScenery }, { projectMeta }, { modelTones, skyOf }] = await Promise.all(
      ['/_nuxt/world/viewer.ts', '/_nuxt/world/scenery.ts', '/_nuxt/@fs/' + card.root + '/shared/projectMeta.ts', '/_nuxt/utils/skies.ts'].map(path => import(path)))
    const model = card.slug && projectMeta(card.slug, card.type, card.presentation).model
    const page = document.createElement('div')
    page.id = 'share'
    page.className = 'public-site'
    page.style.cssText = `position:fixed;inset:0;z-index:999;overflow:hidden;color:#fbf9f5;background:${skyOf(card.sky ?? modelTones[model])}`
    page.innerHTML = `<div style="position:absolute;z-index:1;left:68px;top:0;bottom:0;width:600px;display:flex;flex-direction:column;justify-content:center">
      <p class="small" style="margin:0;font-size:27px;font-weight:550;color:#e2e2da"></p>
      <h1 style="margin:16px 0 0;font-weight:680;font-stretch:122%;letter-spacing:-.022em;line-height:1.02;text-wrap:balance"></h1>
      <p class="line" style="margin:26px 0 0;font-size:29px;line-height:1.4;color:#eceae1"></p></div>
      <div class="art" style="position:absolute;right:0;top:35px;width:560px;height:560px"></div>
      <i style="position:absolute;left:68px;top:0;width:120px;height:10px;background:var(--brand)"></i>`
    page.querySelector('.small').textContent = card.small
    page.querySelector('h1').textContent = card.title
    page.querySelector('.line').textContent = card.line
    document.querySelector('#share')?.remove()
    // Only the card may show, not the page behind it or the development tools.
    for (const node of [...document.body.children, ...document.documentElement.children]) if (node !== document.body && node !== document.head) node.style.setProperty('display', 'none', 'important')
    document.body.append(page)
    // The longest title decides its own size, so nothing is cut off.
    const heading = page.querySelector('h1')
    for (let size = 84; size > 44; size -= 2) { heading.style.fontSize = size + 'px'; if (heading.scrollWidth <= 600 && heading.offsetHeight < 270) break }
    const art = page.querySelector('.art')
    if (card.picture) { art.innerHTML = `<div style="position:relative;isolation:isolate;overflow:hidden;width:590px;margin:24px 0 0 6px"><img src="${card.picture}.webp" style="width:100%;display:block"><i style="position:absolute;inset:0;background:var(--brand);mix-blend-mode:multiply;mask:url(${card.picture}.webp) 0 100%/100% 200% no-repeat"></i></div>`; const img = art.querySelector('img'); await img.decode(); /* The lower half of the file only marks the accent colour. */ img.parentNode.style.height = img.offsetHeight / 2 + 'px'; await new Promise(done => setTimeout(done, 300)); return }
    if (card.photo) { art.innerHTML = `<img src="${card.photo}" style="width:420px;height:420px;margin:70px 0 0 72px;border-radius:28px;object-fit:cover;display:block">`; await art.querySelector('img').decode(); return }
    const canvas = document.createElement('canvas')
    canvas.style.cssText = 'width:560px;height:560px'
    art.append(canvas)
    window.shareView?.dispose()
    window.shareView = createView({ canvas, scenery: modelScenery(model, modelTones[model]), reduced: true, force: true })
    await new Promise(done => setTimeout(done, 450))
  }, { title, line, small, slug, type, presentation, picture, photo, sky, root: process.cwd().replaceAll('\\', '/') })
  return page.screenshot()
}
const save = async (shot, file) => { await sharp(shot).jpeg({ quality: 84, mozjpeg: true }).toFile(file); console.log(file) }

await save(await card({ title: 'Dhamodhara Kannan', small: 'dkthecoder.online', line: 'Full-stack software engineer. Search, event processing and AI tools.', picture: '/img/stills/intro', sky: 'intro' }), out + 'home.jpg')
await save(await card({ title: 'Dhamodhara Kannan', small: 'About', line: 'Full-stack software engineer in Chennai. Work history, skills and results.', photo: '/img/blog/edited_pp.jpg', sky: 'background' }), out + 'about.jpg')
await save(await card({ title: 'Projects', small: 'Dhamodhara Kannan', line: 'Case studies: AI tools for engineers, search, event processing and web platforms.', picture: '/img/stills/projects', sky: 'projects' }), out + 'projects.jpg')
await save(await card({ title: 'Let’s talk', small: 'Contact', line: 'Dhamodhara Kannan, full-stack software engineer in Chennai', picture: '/img/stills/scene-mail', sky: 'connect' }), out + 'contact.jpg')
for (const project of projects) {
  await save(await card({ title: project.title, small: 'Case study', line: 'Dhamodhara Kannan, full-stack software engineer', slug: project.slug, type: project.projectType, presentation: project.presentation }), `${out}${project.slug}.jpg`)
}
await browser.close()
