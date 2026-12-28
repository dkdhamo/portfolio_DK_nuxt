import { desc } from 'drizzle-orm'
import type { H3Event } from 'h3'
import { useDb } from '../database/client'
import { homepageVersions } from '../database/schema'
import { upgradeHome } from '../../shared/home'
import { markTile } from '../../shared/mark'

/** The published colours, or the standard ones while the database cannot answer. */
export async function publishedTheme(event: H3Event) {
  const latest = await orSubstitute(event, useDb().select({ content: homepageVersions.content }).from(homepageVersions).orderBy(desc(homepageVersions.revision)).limit(1).get())
  return upgradeHome(latest?.content).theme
}
/** The picture library is loaded only here, so the vector icon and the install file work without it. */
async function png(theme: Parameters<typeof markTile>[0], size: number, corner?: number) {
  const { default: sharp } = await import('sharp')
  return sharp(Buffer.from(markTile(theme, size, corner))).png().toBuffer()
}

/** An .ico file is a short list of sizes followed by the pictures. */
export function icoFile(pictures: { size: number; data: Buffer }[]) {
  const head = Buffer.alloc(6 + 16 * pictures.length)
  head.writeUInt16LE(1, 2)
  head.writeUInt16LE(pictures.length, 4)
  let start = head.length
  for (const [i, { size, data }] of pictures.entries()) {
    const at = 6 + 16 * i
    head[at] = head[at + 1] = size
    head.writeUInt16LE(1, at + 4)
    head.writeUInt16LE(32, at + 6)
    head.writeUInt32LE(data.length, at + 8)
    head.writeUInt32LE(start, at + 12)
    start += data.length
  }
  return Buffer.concat([head, ...pictures.map(picture => picture.data)])
}

/** Icons follow the theme that is published in the admin. Visitors get a cached copy, renewed within an hour. */
export function sendBrand(event: H3Event, type: string, body: string | Buffer) {
  setResponseHeader(event, 'Content-Type', type)
  cacheReal(event, 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=604800')
  return body
}
/** Sends a drawn icon, or leads to the vector icon when it cannot be drawn. */
async function drawn(event: H3Event, type: string, draw: () => Promise<Buffer>) {
  try { return sendBrand(event, type, await draw()) }
  catch (error) { console.error('Icon not drawn:', error); return sendRedirect(event, '/favicon.svg') }
}
export const brandIcon = (event: H3Event, size: number, corner?: number) =>
  drawn(event, 'image/png', async () => png(await publishedTheme(event), size, corner))
export const favicon = (event: H3Event) => drawn(event, 'image/x-icon', async () => {
  const theme = await publishedTheme(event)
  return icoFile(await Promise.all([32, 48].map(async size => ({ size, data: await png(theme, size) }))))
})
