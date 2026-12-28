// Makes the still pictures that visitors see before 3D loads and whenever it is off.
// Each file holds two pictures, one below the other: the neutral scene, and a mark of the parts in the accent colour,
// which the browser colours. Names that end in "-phone" are for the band above the text on phones and tablets.
// Run it after changing a scene, against the development server:
//   npm run dev:local      then      node scripts/posters.mjs http://localhost:3000 [part of a name]
import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import sharp from 'sharp'

const base = process.argv[2] ?? 'http://localhost:3000'
const only = process.argv[3] ?? ''
const out = 'public/img/stills/'
await mkdir(out, { recursive: true })
const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
  args: ['--enable-gpu', '--ignore-gpu-blocklist'],
})
const page = await browser.newPage({ viewport: { width: 1000, height: 900 }, deviceScaleFactor: 1.25 })
await page.goto(base + '/contact', { waitUntil: 'load' })
await page.evaluate(() => document.fonts.ready)

const names = await page.evaluate(async only => {
  const [viewer, pictures, { keepApart }] = await Promise.all(['viewer', 'pictures', 'tags'].map(name => import(`/_nuxt/world/${name}.ts`)))
  const get = path => fetch(path).then(answer => answer.json())
  const [home, projects, entries] = await Promise.all(['/api/content/home', '/api/projects', '/api/content/experience'].map(get))
  const list = pictures.pictures({
    ...home.world, scenes: pictures.builtIn(),
    // The homepage shows the first six.
    projects: projects.slice(0, 6).map(project => ({ title: project.title, model: pictures.modelOf(project) })),
    roles: entries.map(entry => entry.type === 'education' ? 'Degree' : entry.company.split(/[,—–]/)[0].trim() || entry.title),
  })
  // White parts multiplied by the accent colour look like the live ones. Not quite white, because other parts are white too.
  document.querySelector('.public-site').style.setProperty('--brand', '#fffffe')
  document.querySelector('.public-site').style.setProperty('--bug', '#ff5f8f')
  const frames = async count => { while (count--) await new Promise(requestAnimationFrame) }
  window.draw = async name => {
    const { make, width, height: full, cut, text } = list[name], height = full - cut
    const canvas = document.createElement('canvas'), tags = document.createElement('div')
    canvas.style.cssText = `position:fixed;left:0;top:0;width:${width}px;height:${full}px`
    document.body.append(canvas, tags)
    let view
    await new Promise((shown, failed) => { view = viewer.createView({ canvas, tags, scenery: make(), reduced: true, force: true, shown, failed: () => failed(new Error('No 3D')) }) })
    pictures.dimAccent()
    view.wake()
    await frames(4)
    const font = strong => `${strong ? 700 : 500} ${strong ? text * 1.13 : text}px "DK Archivo"`
    // Text on a canvas does not wait for its font, and the development server can replace the style sheet at any time.
    for (const strong of [false, true]) if (!(await document.fonts.load(font(strong))).length) throw new Error('The font of the labels is missing. Run the script again.')
    const ruler = document.createElement('canvas').getContext('2d')
    // Labels give each other room, like on the page.
    const labels = keepApart([...tags.children].filter(tag => tag.textContent).map(tag => {
      const [x, y] = tag.style.transform.match(/-?[\d.]+(?=px)/g).map(Number), strong = tag.className === 'strong'
      ruler.font = font(strong)
      return { words: tag.textContent, strong, fixed: strong, x, y: y - cut, w: ruler.measureText(tag.textContent).width + text * 1.3, h: text * (strong ? 2.1 : 1.85) }
    }), width, height)
    const picture = mark => {
      const sheet = document.createElement('canvas')
      const scale = canvas.width / width, top = Math.round(cut * scale)
      sheet.width = canvas.width; sheet.height = canvas.height - top
      const pen = sheet.getContext('2d')
      pen.drawImage(canvas, 0, -top)
      pen.scale(scale, scale)
      pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.fontStretch = 'normal'
      for (const { words, strong, x, y, w, h } of labels) {
        // Labels cover the parts behind them, so they are cut out of the mark too.
        pen.fillStyle = mark ? '#000' : strong ? '#fbf9f5' : '#0c1614'
        pen.beginPath(); pen.roundRect(x - w / 2, y - h / 2, w, h, text / 3); pen.fill()
        if (mark) continue
        pen.font = font(strong)
        pen.fillStyle = strong ? '#14201e' : '#fbf9f5'
        pen.fillText(words, x, y + text / 15)
      }
      return sheet.toDataURL('image/png')
    }
    const neutral = picture(false)
    pictures.maskAccent()
    view.wake()
    await frames(4)
    const result = [neutral, picture(true)]
    view.dispose()
    canvas.remove(); tags.remove()
    return result
  }
  return Object.keys(list).filter(name => name.includes(only))
}, only)

const bytes = url => Buffer.from(url.split(',')[1], 'base64')
async function save(name, [neutral, mark]) {
  // The brightness of the mark becomes the opacity of the accent colour. Other parts are not quite black, so the darkest tones count as nothing.
  const { data, info: { width, height } } = await sharp(mark).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  for (let i = 0; i < data.length; i += 4) { data[i + 3] = Math.max(0, Math.min(255, Math.round((data[i] * data[i + 3] / 255 - 40) * 1.3))); data[i] = data[i + 1] = data[i + 2] = 0 }
  const accent = !name.startsWith('part-'), layers = [{ input: neutral, left: 0, top: 0 }]
  if (accent) layers.push({ input: data, raw: { width, height, channels: 4 }, left: 0, top: height })
  const { size } = await sharp({ create: { width, height: accent ? height * 2 : height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(layers).webp({ quality: 78, alphaQuality: 80, effort: 6 }).toFile(`${out}${name}.webp`)
  // The edge between the two pictures must stay empty, or a line of one shows in the other.
  const row = width * 4, touches = accent && [...data.subarray(0, row * 2)].some(Boolean)
  console.log(name, Math.round(size / 1024) + ' KB' + (touches ? '  WARNING: an accent part touches the upper edge' : ''))
}
// One picture is packed while the next one is drawn.
let packing = Promise.resolve()
for (const name of names) {
  const drawn = (await page.evaluate(name => window.draw(name), name)).map(bytes)
  await packing
  packing = save(name, drawn)
}
await packing
await browser.close()
