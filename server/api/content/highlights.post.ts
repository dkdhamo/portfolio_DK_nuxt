import { validEntry } from '../../../shared/publishing'
import { useDb } from '../../database/client'
import { highlights } from '../../database/schema'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const body = await readBody(event)
  if (!validEntry('highlights',body)) throw createError({statusCode:400,statusMessage:'Invalid highlights fields'})
  const db = useDb()
  const result = await db.insert(highlights).values({
    value: body.value,
    label: body.label,
    sortOrder: body.sortOrder ?? 0,
  }).returning()
  return result[0]
})
