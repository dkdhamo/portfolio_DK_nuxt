import { useDb } from '../../../database/client'
import { contactSubmissions } from '../../../database/schema'
import { eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  await useDb().delete(contactSubmissions).where(eq(contactSubmissions.id, studioId(getRouterParam(event, 'id'))))
  return { success: true }
})
