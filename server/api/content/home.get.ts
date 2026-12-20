import { desc } from 'drizzle-orm'
import { useDb } from '../../database/client'
import { homepageVersions as versions } from '../../database/schema'
import { defaults, validHome } from '../../../shared/home'

export default defineEventHandler(async () => {
  try {
    const latest = await useDb().select({ content: versions.content }).from(versions)
      .orderBy(desc(versions.revision)).limit(1).get()
    return validHome(latest?.content) ? latest.content : defaults
  } catch (error) {
    // Allow a rolling deployment while the additive table migration is pending.
    if (/no such table: homepage_versions/i.test(String((error as Error).cause ?? error))) return defaults
    throw error
  }
})
