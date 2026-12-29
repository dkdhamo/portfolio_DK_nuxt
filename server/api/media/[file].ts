import { eq } from 'drizzle-orm'
import { useDb } from '../../database/client'
import { media } from '../../database/schema'

export default defineEventHandler(async event => {
  const file = getRouterParam(event,'file') ?? ''
  if (!/^[1-9]\d*\.webp$/.test(file)) throw createError({statusCode:404})
  const image = await useDb().select({bytes:media.bytes}).from(media).where(eq(media.id,studioId(file.split('.')[0]))).get()
  if (!image) throw createError({statusCode:404})
  // A number is never used twice and a picture never changes. A deleted one leaves the shared copies within a day.
  setResponseHeaders(event,{ 'Content-Type':'image/webp','X-Content-Type-Options':'nosniff',
    'Cache-Control':'public, max-age=31536000, s-maxage=86400, immutable', 'Content-Security-Policy':"default-src 'none'" })
  return Buffer.from(image.bytes)
})
