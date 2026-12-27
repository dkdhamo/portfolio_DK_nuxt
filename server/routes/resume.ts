import { eq } from 'drizzle-orm'
import { useDb } from '../database/client'
import { personalInfo } from '../database/schema'
import { resumeUrl } from '../../shared/resume'

/** A short address that always opens the current resume, also for links that were shared long ago. */
export default defineEventHandler(async event => {
  const row = await useDb().select({ url: personalInfo.cvUrl }).from(personalInfo).where(eq(personalInfo.id, 1)).get().catch(() => undefined)
  setResponseHeaders(event, { 'Cache-Control': 'public, max-age=0, s-maxage=60', 'X-Robots-Tag': 'noindex' })
  return sendRedirect(event, resumeUrl(row?.url), 302)
})
