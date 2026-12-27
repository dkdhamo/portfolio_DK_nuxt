import { asc, eq, getTableColumns, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/sqlite-core'
import type { LibSQLDatabase } from 'drizzle-orm/libsql'
import { projects } from '../database/schema'
import { employerOf, type Job } from '../../shared/career'

const order = [asc(projects.sortOrder), asc(projects.id)]

/** Visitors see the employer when the work history names it. The client field itself never leaves the server. */
const open = <T extends { client: string }>({ client, ...project }: T, jobs: Job[]) => ({ ...project, employer: employerOf(client, jobs) })

export async function publicProjects<T extends Record<string, unknown>>(db: LibSQLDatabase<T>, jobs: Job[] | Promise<Job[]> = []) {
  const [rows, history] = await Promise.all([db.select({
    id: projects.id, slug: projects.slug, title: projects.title,
    year: projects.year, client: projects.client,
    projectType: projects.projectType, summary: projects.summary,
    thumbnailUrl: projects.thumbnailUrl, tools: projects.tools,
  }).from(projects).where(eq(projects.active, true)).orderBy(...order), jobs])
  return rows.map(row => open(row, history))
}

// Select only IDs in the window. Filtering by slug inside the window would
// discard the neighbours. Fetch the body and successor in one SQLite snapshot.
export async function publicStudy<T extends Record<string, unknown>>(db: LibSQLDatabase<T>, slug: string, jobs: Job[] | Promise<Job[]> = []) {
  const nextProject = alias(projects, 'successor')
  const sequence = db.select({
    key: projects.id,
    nextKey: sql<number>`coalesce(
      lead(${projects.id}) over (order by ${projects.sortOrder}, ${projects.id}),
      first_value(${projects.id}) over (order by ${projects.sortOrder}, ${projects.id})
    )`.as('next_key'),
  }).from(projects).where(eq(projects.active, true)).as('sequence')

  const [row, history] = await Promise.all([db.select({
    ...getTableColumns(projects),
    nextId: nextProject.id,
    nextSlug: nextProject.slug,
    nextTitle: nextProject.title,
  }).from(projects)
    .innerJoin(sequence, eq(sequence.key, projects.id))
    .innerJoin(nextProject, eq(nextProject.id, sequence.nextKey))
    .where(eq(projects.slug, slug)).get(), jobs])

  if (!row) return null
  const { nextId, nextSlug, nextTitle, ...project } = row
  return { ...open(project, history), next: nextSlug === slug ? null : { id: nextId, slug: nextSlug, title: nextTitle } }
}
