import { desc, eq, inArray, sql } from 'drizzle-orm'
import { useDb } from '../database/client'
import { presentations, projects, drafts } from '../database/schema'
import { slugify } from './slugify'
import { emptyPresentation, projectProblems, type Presentation } from '../../shared/publishing'

export async function attachPresentation<T extends { id: number }>(rows: T[]) {
  const byId = new Map<number, Presentation>()
  if (rows.length) {
    try {
      const records = await useDb().select().from(presentations).where(inArray(presentations.projectId,rows.map(p => p.id)))
      for (const row of records) byId.set(row.projectId,row.content)
    } catch (error) {
      if (!/no such table: project_presentation/.test(String((error as Error).cause ?? error))) throw error
    }
  }
  return rows.map(row => ({ ...row, presentation: byId.get(row.id) ?? null }))
}

export function studioId(raw: string | undefined) {
  if (!raw || !/^[1-9]\d*$/.test(raw) || !Number.isSafeInteger(Number(raw))) {
    throw createError({ statusCode:400, statusMessage:'Invalid record number' })
  }
  return Number(raw)
}

export async function publishProject(body: Record<string,any>, author: string, id?: number) {
  const problems = projectProblems(body)
  if (problems.length) throw createError({statusCode:400,statusMessage:'Check the project',data:{problems}})
  const slug = slugify(body.slug || body.title)
  const taken = await useDb().select({id:projects.id}).from(projects).where(eq(projects.slug,slug)).get()
  if (taken && taken.id !== id) throw createError({statusCode:409,statusMessage:'Another project already uses this web address name',
    data:{problems:['Web address name: another project already uses "' + slug + '".']}})
  const { title, projectType, client, tools, year, summary, problem, approach, outcome,
    previewUrl, repoUrl, thumbnailUrl, active, images, presentation } = body
  const values = { slug, title, projectType, client: client ?? '', tools: tools ?? '',
    year: year ?? '', summary: summary ?? '', problem: problem ?? '', approach: approach ?? '', outcome: outcome ?? '',
    previewUrl: previewUrl ?? '', repoUrl: repoUrl ?? '', thumbnailUrl: thumbnailUrl ?? '',
    images: JSON.stringify(images), active }
  return useDb().transaction(async tx => {
    let former: string[] = [], saved: Presentation | undefined
    if (id) {
      const previous = await tx.select().from(projects).where(eq(projects.id,id)).get()
      if (!previous) throw createError({statusCode:404,statusMessage:'Project missing'})
      const extra = await tx.select().from(presentations).where(eq(presentations.projectId,id)).get()
      saved = extra?.content
      former = [...new Set([...(saved?.former ?? []), previous.slug])].filter(name => name !== slug).slice(-20)
      await tx.insert(drafts).values({scope:'project-' + id, author, saved:Date.now(),
        content:{...previous, imagesRaw:JSON.parse(previous.images).join('\n'),presentation:extra?.content ?? null}})
    }
    const [project] = id ? await tx.update(projects).set(values).where(eq(projects.id,id)).returning()
      : await tx.insert(projects).values({...values,sortOrder:sql`(SELECT coalesce(max(sort_order), 0) + 1 FROM projects)`}).returning()
    if (!project) throw createError({statusCode:409})
    // The names a project had before come from the server only.
    const { former: _, ...content } = { ...(presentation ?? saved ?? emptyPresentation()) } as Presentation
    if (former.length) (content as Presentation).former = former
    if (presentation || former.length) await tx.insert(presentations).values({projectId:project.id,content})
      .onConflictDoUpdate({target:presentations.projectId,set:{content}})
    return project
  })
}

export async function recentDrafts(scope: string) {
  return useDb().select().from(drafts).where(eq(drafts.scope,scope)).orderBy(desc(drafts.id)).limit(12)
}
