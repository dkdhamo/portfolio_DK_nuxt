import { eq } from 'drizzle-orm'
import { useDb } from '../../database/client'
import { files } from '../../database/schema'

export default defineEventHandler(async event => {
  const file = getRouterParam(event, 'file') ?? ''
  if (!/^[1-9]\d*\.pdf$/.test(file)) throw createError({ statusCode: 404 })
  const row = await useDb().select({ bytes: files.bytes, name: files.name }).from(files).where(eq(files.id, studioId(file.split('.')[0]))).get()
    .catch(error => { if (missingTable(error)) return undefined; throw error })
  if (!row) throw createError({ statusCode: 404 })
  setResponseHeaders(event, {
    'Content-Type': 'application/pdf', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'public, max-age=300',
    'Content-Disposition': `inline; filename="${row.name}"`,
  })
  return Buffer.from(row.bytes)
})
