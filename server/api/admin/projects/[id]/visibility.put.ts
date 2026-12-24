import { eq } from 'drizzle-orm'
import { useDb } from '../../../../database/client'
import { projects } from '../../../../database/schema'

export default defineEventHandler(async event => {
  await requireAdmin(event)
  const body = await readBody(event)
  if (typeof body?.hidden !== 'boolean') throw createError({ statusCode: 400, statusMessage: 'Choose shown or hidden' })
  await useDb().update(projects).set({ active: !body.hidden }).where(eq(projects.id, studioId(getRouterParam(event, 'id'))))
  return { success: true }
})
