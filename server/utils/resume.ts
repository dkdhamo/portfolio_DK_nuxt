import { eq } from 'drizzle-orm'
import type { H3Event } from 'h3'
import { useDb } from '../database/client'
import { personalInfo } from '../database/schema'
import { bundledResume, resumeUrl } from '../../shared/resume'

/** The address of the resume in use, or of the included one while the database cannot answer. */
export async function currentResume(event: H3Event) {
  const row = await orSubstitute(event, useDb().select({ url: personalInfo.cvUrl }).from(personalInfo).where(eq(personalInfo.id, 1)).get())
  return resumeUrl(row?.url)
}
/** The PDF that comes with the site. */
export async function includedResume() {
  return { name: bundledResume.split('/').pop()!, bytes: await useStorage('assets:server').getItemRaw('resume.pdf') as Uint8Array }
}

/** `open` is false for a PDF that only the owner may see. The shared caches never keep that one. */
export function sendPdf(event: H3Event, { name, bytes }: { name: string; bytes: Uint8Array }, open = true) {
  setResponseHeaders(event, { 'Content-Type': 'application/pdf', 'X-Content-Type-Options': 'nosniff', 'Content-Disposition': `inline; filename="${name}"` })
  cacheReal(event, open ? 'public, max-age=300, s-maxage=60' : 'private, no-store')
  return Buffer.from(bytes)
}
/**
 * A resume that was replaced or deleted. People saved and forwarded its address, so it leads to the one in use.
 * It leads there directly: a shared copy of the answer of /resume may still name the old one for a minute.
 */
export function leadToResume(event: H3Event, current: string) {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  return sendRedirect(event, current, 302)
}
