import { desc, eq } from 'drizzle-orm'
import { useDb } from '../database/client'
import { homepageVersions, personalInfo, presentations, projects } from '../database/schema'

/** Finds every published place that shows an uploaded file, so nothing in use is deleted by accident. */
export async function fileUsage() {
  const db = useDb()
  const optional = <T>(rows: Promise<T[]>) => rows.catch(error => { if (missingTable(error)) return [] as T[]; throw error })
  const [work, extra, info, home] = await Promise.all([
    db.select({ id: projects.id, title: projects.title, cover: projects.thumbnailUrl, images: projects.images }).from(projects),
    optional(db.select().from(presentations)),
    db.select({ photo: personalInfo.profileImageUrl, resume: personalInfo.cvUrl }).from(personalInfo).where(eq(personalInfo.id, 1)),
    optional(db.select({ content: homepageVersions.content }).from(homepageVersions).orderBy(desc(homepageVersions.revision)).limit(1)),
  ])
  const places: [name: string, text: string][] = [
    ...work.map(row => ['Project: ' + row.title, JSON.stringify([row.cover, row.images, extra.find(item => item.projectId === row.id)?.content])] as [string, string]),
    ['Profile portrait', info[0]?.photo ?? ''], ['Resume', info[0]?.resume ?? ''], ['Site editor', JSON.stringify(home[0]?.content ?? '')],
  ]
  return (path: string) => places.filter(([, text]) => text.includes(path)).map(([name]) => name)
}
