import { validEntry } from '../../../../shared/publishing'
import { useDb } from '../../../database/client'
import { highlights } from '../../../database/schema'
import { eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const id = studioId(getRouterParam(event, 'id'))
  const body = await readBody(event)
  if (!validEntry('highlights',body)) throw createError({statusCode:400,statusMessage:'Invalid highlights fields'})
  const db = useDb()
  await db.update(highlights).set({
    value: body.value,
    label: body.label,
    sortOrder: body.sortOrder,
  }).where(eq(highlights.id, id))
  return { success: true }
})
