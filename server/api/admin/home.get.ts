import { desc } from 'drizzle-orm'
import { useDb } from '../../database/client'
import { newNames } from '../../database/public-projects'
import { homepageVersions } from '../../database/schema'
import { followProjects, upgradeHome } from '../../../shared/home'

export default defineEventHandler(async event => {
  await requireAdmin(event)
  const [versions, names] = await Promise.all([
    useDb().select().from(homepageVersions).orderBy(desc(homepageVersions.revision)).limit(10),
    newNames(useDb()).catch(error => { if (missingTable(error)) return new Map<string, string>(); throw error }),
  ])
  return names.size ? versions.map(version => ({ ...version, content: followProjects(upgradeHome(version.content), names) })) : versions
})
