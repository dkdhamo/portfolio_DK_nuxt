import { eq } from 'drizzle-orm'
import { useDb } from '../../database/client'
import { personalInfo } from '../../database/schema'

export default defineEventHandler(async () => {
  const [info, highlights] = await Promise.all([
    useDb().select().from(personalInfo).where(eq(personalInfo.id, 1)).get(),
    publicEntries('highlights'),
  ])
  return { info, highlights }
})
