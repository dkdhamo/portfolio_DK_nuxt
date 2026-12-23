import { eq } from 'drizzle-orm'
import { useDb } from '../../../database/client'
import { media } from '../../../database/schema'

export default defineEventHandler(async event => {
  await requireAdmin(event)
  const id = studioId(getRouterParam(event, 'id'))
  const used = (await fileUsage())(`/api/media/${id}.webp`)
  if (used.length) throw createError({ statusCode: 409, statusMessage: 'This image is still in use', data: { problems: ['Still used in: ' + used.join(', ')] } })
  await useDb().delete(media).where(eq(media.id, id))
  return { success: true }
})
