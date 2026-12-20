import { useDb } from '../../database/client'
import { projects } from '../../database/schema'
import { asc } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const db = useDb()
  return attachPresentation(await db.select().from(projects).orderBy(asc(projects.sortOrder)))
})
