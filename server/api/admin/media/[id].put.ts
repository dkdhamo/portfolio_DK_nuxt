import { eq } from 'drizzle-orm'
import { useDb } from '../../../database/client'
import { media } from '../../../database/schema'
import { bounded } from '../../../../shared/publishing'

export default defineEventHandler(async event => {
  await requireAdmin(event)
  const body = await readBody(event)
  if (!bounded(body?.caption, 160, true)) throw createError({ statusCode: 400, statusMessage: 'Describe the image in 1 to 160 characters' })
  await useDb().update(media).set({ caption: body.caption.trim() }).where(eq(media.id, studioId(getRouterParam(event, 'id'))))
  return { success: true }
})
