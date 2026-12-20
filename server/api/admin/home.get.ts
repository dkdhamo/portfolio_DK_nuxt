import { desc } from 'drizzle-orm'
import { useDb } from '../../database/client'
import { homepageVersions } from '../../database/schema'

export default defineEventHandler(async event => {
  await requireAdmin(event)
  return useDb().select().from(homepageVersions).orderBy(desc(homepageVersions.revision)).limit(10)
})
