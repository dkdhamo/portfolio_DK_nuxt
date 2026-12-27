import { desc } from 'drizzle-orm'
import { useDb } from '../../database/client'
import { homepageVersions as versions } from '../../database/schema'
import { newNames } from '../../database/public-projects'
import { defaultHome, followProjects, upgradeHome, validHome } from '../../../shared/home'

export default defineEventHandler(async () => {
  try {
    const [latest, names] = await Promise.all([
      useDb().select({ content: versions.content }).from(versions).orderBy(desc(versions.revision)).limit(1).get(),
      newNames(useDb()).catch(error => { if (missingTable(error)) return new Map<string, string>(); throw error }),
    ])
    const home = upgradeHome(latest?.content)
    return followProjects(validHome(home) ? home : defaultHome(), names)
  } catch (error) {
    // Allow a rolling deployment while the additive table migration is pending.
    if (/no such table: homepage_versions/i.test(String((error as Error).cause ?? error))) return defaultHome()
    throw error
  }
})
