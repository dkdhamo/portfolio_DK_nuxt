import { desc } from 'drizzle-orm'
import { useDb } from '../../database/client'
import { activity } from '../../database/schema'
export default defineEventHandler(async event => {
  await requireAdmin(event)
  return useDb().select().from(activity).orderBy(desc(activity.id)).limit(80)
})
