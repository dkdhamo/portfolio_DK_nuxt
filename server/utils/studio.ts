import { desc, eq, inArray } from 'drizzle-orm'
import { useDb } from '../database/client'
import { presentations, projects, drafts } from '../database/schema'
import { slugify } from './slugify'
import { validProject, type Presentation } from '../../shared/publishing'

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
  if (!validProject(body)) throw createError({statusCode:400,statusMessage:'Check project fields, URLs and walkthrough steps'})
  const { title, projectType, client, tools, year, summary, problem, approach, outcome,
    previewUrl, repoUrl, thumbnailUrl, sortOrder, active, images, presentation } = body
  const values = { slug: slugify(body.slug || title), title, projectType, client: client ?? '', tools: tools ?? '',
    year: year ?? '', summary: summary ?? '', problem: problem ?? '', approach: approach ?? '', outcome: outcome ?? '',
    previewUrl: previewUrl ?? '', repoUrl: repoUrl ?? '', thumbnailUrl: thumbnailUrl ?? '',
    images: JSON.stringify(images), sortOrder, active }
  return useDb().transaction(async tx => {
    if (id) {
      const previous = await tx.select().from(projects).where(eq(projects.id,id)).get()
      if (!previous) throw createError({statusCode:404,statusMessage:'Project missing'})
      const extra = await tx.select().from(presentations).where(eq(presentations.projectId,id)).get()
      await tx.insert(drafts).values({scope:'project-' + id, author, saved:Date.now(),
        content:{...previous, imagesRaw:JSON.parse(previous.images).join('\n'),presentation:extra?.content ?? null}})
    }
    const [project] = id ? await tx.update(projects).set(values).where(eq(projects.id,id)).returning()
      : await tx.insert(projects).values(values).returning()
    if (!project) throw createError({statusCode:409})
    if (presentation) await tx.insert(presentations).values({projectId:project.id,content:presentation})
      .onConflictDoUpdate({target:presentations.projectId,set:{content:presentation}})
    return project
  })
}

export async function recentDrafts(scope: string) {
  return useDb().select().from(drafts).where(eq(drafts.scope,scope)).orderBy(desc(drafts.id)).limit(12)
}
