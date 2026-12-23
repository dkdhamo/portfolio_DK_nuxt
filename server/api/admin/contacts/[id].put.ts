import { useDb } from '../../../database/client'
import { contactSubmissions } from '../../../database/schema'
import { eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const body = await readBody(event)
  if (typeof body?.read !== 'boolean') throw createError({ statusCode: 400, statusMessage: 'Choose read or unread' })
  await useDb().update(contactSubmissions).set({ isRead: body.read }).where(eq(contactSubmissions.id, studioId(getRouterParam(event, 'id'))))
  return { success: true }
})
