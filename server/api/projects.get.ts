import { useDb } from '../database/client'
import { projects } from '../database/schema'
import { asc, eq } from 'drizzle-orm'

export default defineEventHandler(async () => {
  const db = useDb()
  return db.select({
    id: projects.id, slug: projects.slug, title: projects.title,
    projectType: projects.projectType, summary: projects.summary,
    thumbnailUrl: projects.thumbnailUrl, tools: projects.tools,
  }).from(projects).where(eq(projects.active, true)).orderBy(asc(projects.sortOrder), asc(projects.id))
})
