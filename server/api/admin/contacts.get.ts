import { useDb } from '../../database/client'
import { contactSubmissions } from '../../database/schema'
import { desc } from 'drizzle-orm'
import { messageLimit } from '../../../shared/contact'

/** A flood of long messages would make the answer larger than the server may send, and then none could be deleted. */
export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  return useDb().select().from(contactSubmissions).orderBy(desc(contactSubmissions.createdAt)).limit(messageLimit)
})
