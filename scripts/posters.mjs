// Makes the still pictures that visitors see before 3D loads and whenever it is off.
// Run it after changing a scene, against the development server:
//   npm run dev:local      then      node scripts/posters.mjs http://localhost:3000
import { chromium } from 'playwright-core'
import { writeFile, mkdir } from 'node:fs/promises'
import sharp from 'sharp'

const base = process.argv[2] ?? 'http://localhost:3000'
const only = process.argv[3]
const out = 'public/img/world/'
await mkdir(out, { recursive: true })
const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
  args: ['--enable-gpu', '--ignore-gpu-blocklist'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.25 })

if (only !== 'models') {
  await page.goto(base, { waitUntil: 'load' })
  await page.waitForTimeout(1500)
  await page.mouse.move(700, 4)
  await page.waitForSelector('.journey.live')
  await page.addStyleTag({ content: '.panel, .hint, .trace, .masthead { visibility: hidden !important }' })
  for (const name of await page.$$eval('.stop', nodes => nodes.map(node => node.id))) {
    await page.evaluate(id => scrollTo({ top: document.getElementById(id).getBoundingClientRect().top + scrollY, behavior: 'instant' }), name)
    await page.waitForTimeout(1300)
    const shot = await page.screenshot({ clip: { x: 640, y: 110, width: 800, height: 690 } })
    await sharp(shot).resize(900).webp({ quality: 74 }).toFile(`${out}${name}.webp`)
  }
}
if (only !== 'stops') {
  await page.goto(base + '/contact', { waitUntil: 'load' })
  const pictures = await page.evaluate(async () => {
    const [{ createView }, scenery] = await Promise.all([import('/_nuxt/world/viewer.ts'), import('/_nuxt/world/scenery.ts')])
    const result = {}
    for (const [name, [make, width, height]] of Object.entries(scenery.pictures())) {
      const canvas = document.createElement('canvas')
      canvas.style.cssText = `position:fixed;left:0;top:0;width:${width}px;height:${height}px`
      document.body.append(canvas)
      const view = createView({ canvas, scenery: make(), reduced: true, force: true })
      await new Promise(done => setTimeout(done, 350))
      result[name] = canvas.toDataURL('image/png')
      view.dispose()
      canvas.remove()
    }
    return result
  })
  for (const [name, url] of Object.entries(pictures)) {
    await writeFile(`${out}${name}.webp`, await sharp(Buffer.from(url.split(',')[1], 'base64')).webp({ quality: 78, alphaQuality: 85 }).toBuffer())
  }
}
await browser.close()
