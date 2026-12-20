import { validEntry } from '../../../../shared/publishing'
import { useDb } from '../../../database/client'
import { skills } from '../../../database/schema'
import { eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const id = studioId(getRouterParam(event, 'id'))
  const body = await readBody(event)
  if (!validEntry('skills',body)) throw createError({statusCode:400,statusMessage:'Invalid skills fields'})
  const db = useDb()
  await db.update(skills).set({
    name: body.name,
    category: body.category,
    sortOrder: body.sortOrder,
  }).where(eq(skills.id, id))
  return { success: true }
})
