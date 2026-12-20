import { validEntry } from '../../../shared/publishing'
import { useDb } from '../../database/client'
import { experience } from '../../database/schema'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const body = await readBody(event)
  if (!validEntry('experience',body)) throw createError({statusCode:400,statusMessage:'Invalid experience fields'})
  const db = useDb()
  const result = await db.insert(experience).values({
    year: body.year,
    title: body.title,
    company: body.company,
    description: body.description,
    type: body.type ?? 'work',
    sortOrder: body.sortOrder ?? 0,
  }).returning()
  return result[0]
})
