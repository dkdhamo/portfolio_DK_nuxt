import { validEntry } from '../../../shared/publishing'
import { useDb } from '../../database/client'
import { skills } from '../../database/schema'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const body = await readBody(event)
  if (!validEntry('skills',body)) throw createError({statusCode:400,statusMessage:'Invalid skills fields'})
  const db = useDb()
  const result = await db.insert(skills).values({
    name: body.name,
    category: body.category ?? 'Other',
    sortOrder: body.sortOrder ?? 0,
  }).returning()
  return result[0]
})
