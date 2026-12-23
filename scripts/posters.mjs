// Captures the still picture of every homepage stop from the running site.
// The pictures are shown before 3D loads and whenever it is off.
// Usage: CHROME_PATH=... node scripts/posters.mjs http://127.0.0.1:3011
import { chromium } from 'playwright-core'
import sharp from 'sharp'

const base = process.argv[2] ?? 'http://127.0.0.1:3011'
const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
  args: ['--enable-gpu', '--ignore-gpu-blocklist'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.25 })
await page.goto(base, { waitUntil: 'load' })
await page.waitForTimeout(500)
await page.mouse.move(700, 4)
await page.waitForSelector('.journey.live')
await page.addStyleTag({ content: '.panel, .hint, .trace, .masthead { visibility: hidden !important }' })
for (const name of await page.$$eval('.stop', nodes => nodes.map(node => node.id))) {
  await page.evaluate(id => scrollTo({ top: document.getElementById(id).getBoundingClientRect().top + scrollY, behavior: 'instant' }), name)
  await page.waitForTimeout(1300)
  const shot = await page.screenshot({ clip: { x: 640, y: 110, width: 800, height: 690 } })
  await sharp(shot).resize(900).webp({ quality: 74 }).toFile(`public/img/world/${name}.webp`)
}
await browser.close()
