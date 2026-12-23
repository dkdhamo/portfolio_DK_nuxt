import { desc } from 'drizzle-orm'
import { useDb } from '../../database/client'
import { homepageVersions as versions } from '../../database/schema'
import { defaultHome, upgradeHome, validHome } from '../../../shared/home'

export default defineEventHandler(async () => {
  try {
    const latest = await useDb().select({ content: versions.content }).from(versions)
      .orderBy(desc(versions.revision)).limit(1).get()
    const home = upgradeHome(latest?.content)
    return validHome(home) ? home : defaultHome()
  } catch (error) {
    // Allow a rolling deployment while the additive table migration is pending.
    if (/no such table: homepage_versions/i.test(String((error as Error).cause ?? error))) return defaultHome()
    throw error
  }
})
