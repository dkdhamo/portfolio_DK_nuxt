import { eq } from 'drizzle-orm'
import { useDb } from '../../database/client'
import { files } from '../../database/schema'

/** An uploaded PDF. Visitors get the ones the site uses. Only the owner can open the others. */
export default defineEventHandler(async event => {
  const file = getRouterParam(event, 'file') ?? '', path = '/api/files/' + file
  if (!/^[1-9]\d*\.pdf$/.test(file)) throw createError({ statusCode: 404 })
  const [row, current] = await Promise.all([
    orSubstitute(event, useDb().select({ bytes: files.bytes, name: files.name }).from(files).where(eq(files.id, studioId(file.split('.')[0]))).get()),
    currentResume(event),
  ])
  if (current.endsWith(path)) return sendPdf(event, row ?? await includedResume())
  if (row && (await fileUsage())(path).length) return sendPdf(event, row)
  if (row && await signedIn(event)) return sendPdf(event, row, false)
  return leadToResume(event, current)
})
