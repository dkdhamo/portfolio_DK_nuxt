// Makes the still pictures that visitors see before 3D loads and whenever it is off.
// Each picture is neutral. A second one ("-tint") marks the parts in the accent colour, and the browser colours them.
// Run it after changing a scene, against the development server:
//   npm run dev:local      then      node scripts/posters.mjs http://localhost:3000 [part of a name]
import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import sharp from 'sharp'

const base = process.argv[2] ?? 'http://localhost:3000'
const only = process.argv[3] ?? ''
const out = 'public/img/scenes/'
await mkdir(out, { recursive: true })
const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
  args: ['--enable-gpu', '--ignore-gpu-blocklist'],
})
const page = await browser.newPage({ viewport: { width: 1000, height: 900 }, deviceScaleFactor: 1.25 })
await page.goto(base + '/contact', { waitUntil: 'load' })
await page.evaluate(() => document.fonts.ready)

const names = await page.evaluate(async only => {
  const [viewer, kit, pictures] = await Promise.all(['viewer', 'kit', 'pictures'].map(name => import(`/_nuxt/world/${name}.ts`)))
  const get = path => fetch(path).then(answer => answer.json())
  const [home, projects, entries] = await Promise.all(['/api/content/home', '/api/projects', '/api/content/experience'].map(get))
  const list = pictures.pictures({
    ...home.world, scenes: pictures.builtIn(),
    projects: projects.map(project => ({ title: project.title, model: pictures.modelOf(project) })),
    roles: entries.map(entry => entry.type === 'education' ? 'Degree' : entry.company.split(/[,—–]/)[0].trim() || entry.title),
  })
  // Pale enough to be coloured by multiplying, dark enough to keep its shading.
  document.querySelector('.public-site').style.setProperty('--brand', '#dcdcdc')
  document.querySelector('.public-site').style.setProperty('--bug', '#ff5f8f')
  const wait = ms => new Promise(done => setTimeout(done, ms))
  window.draw = async name => {
    const [make, width, height] = list[name]
    const canvas = document.createElement('canvas'), tags = document.createElement('div')
    canvas.style.cssText = `position:fixed;left:0;top:0;width:${width}px;height:${height}px`
    document.body.append(canvas, tags)
    const scenery = make()
    const view = viewer.createView({ canvas, tags, scenery, reduced: true, force: true })
    pictures.dimAccent()
    view.wake()
    await wait(300)
    const picture = document.createElement('canvas')
    picture.width = canvas.width; picture.height = canvas.height
    const pen = picture.getContext('2d'), scale = canvas.width / width
    pen.drawImage(canvas, 0, 0)
    pen.scale(scale, scale)
    pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.fontStretch = 'normal'
    for (const tag of tags.children) {
      if (!tag.textContent) continue
      const [x, y] = tag.style.transform.match(/-?[\d.]+(?=px)/g).map(Number), strong = tag.className === 'strong'
      pen.font = `${strong ? 700 : 500} ${strong ? 17 : 15}px "DK Archivo"`
      const wide = pen.measureText(tag.textContent).width + 20, tall = strong ? 32 : 28, left = Math.max(2, Math.min(width - wide - 2, x - wide / 2))
      pen.fillStyle = strong ? '#fbf9f5' : '#0c1614'
      pen.beginPath(); pen.roundRect(left, y - tall / 2, wide, tall, 5); pen.fill()
      pen.fillStyle = strong ? '#14201e' : '#fbf9f5'
      pen.fillText(tag.textContent, left + wide / 2, y + 1)
    }
    const neutral = picture.toDataURL('image/png')
    pictures.maskAccent()
    view.wake()
    await wait(200)
    // Labels cover the parts behind them, so they are cut out of the mark too.
    const mark = document.createElement('canvas')
    mark.width = canvas.width; mark.height = canvas.height
    const ink = mark.getContext('2d')
    ink.drawImage(canvas, 0, 0)
    ink.scale(scale, scale)
    ink.fillStyle = '#000'
    ink.font = pen.font
    for (const tag of tags.children) {
      if (!tag.textContent) continue
      const [x, y] = tag.style.transform.match(/-?[\d.]+(?=px)/g).map(Number), strong = tag.className === 'strong'
      ink.font = `${strong ? 700 : 500} ${strong ? 17 : 15}px "DK Archivo"`
      const wide = ink.measureText(tag.textContent).width + 20, tall = strong ? 32 : 28, left = Math.max(2, Math.min(width - wide - 2, x - wide / 2))
      ink.beginPath(); ink.roundRect(left, y - tall / 2, wide, tall, 5); ink.fill()
    }
    const result = [neutral, mark.toDataURL('image/png')]
    view.dispose()
    canvas.remove(); tags.remove()
    return result
  }
  return Object.keys(list).filter(name => name.includes(only))
}, only)

const bytes = url => Buffer.from(url.split(',')[1], 'base64')
for (const name of names) {
  const [neutral, mark] = (await page.evaluate(name => window.draw(name), name)).map(bytes)
  const { info } = await sharp(neutral).webp({ quality: 78, alphaQuality: 85 }).toFile(`${out}${name}.webp`).then(info => ({ info }))
  let size = info.size
  if (!name.startsWith('part-')) {
    // The brightness of the mark becomes the opacity of the tint.
    const { data, info: shape } = await sharp(mark).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
    for (let i = 0; i < data.length; i += 4) { data[i + 3] = Math.round(data[i] * data[i + 3] / 255); data[i] = data[i + 1] = data[i + 2] = 0 }
    size += (await sharp(data, { raw: { width: shape.width, height: shape.height, channels: 4 } }).webp({ quality: 20, alphaQuality: 70 }).toFile(`${out}${name}-tint.webp`)).size
  }
  console.log(name, Math.round(size / 1024) + ' KB')
}
await browser.close()
