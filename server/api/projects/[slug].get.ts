import { useDb } from '../../database/client'
import { publicStudy } from '../../database/public-projects'
import { projectMeta } from '../../../shared/projectMeta'

export default defineEventHandler(async (event) => {
  const project = await publicStudy(useDb(), getRouterParam(event, 'slug')!, publicEntries('experience'))
  if (!project) throw createError({ statusCode: 404, statusMessage: 'Project not found' })
  const [study, next] = await attachPresentation([project, ...(project.next ? [project.next] : [])] as { id: number }[]) as any[]
  return {
    ...(study as typeof project & { presentation: import('../../../shared/publishing').Presentation | null }),
    next: next ? { slug: next.slug as string, title: next.title as string, model: projectMeta(next.slug, '', next.presentation).model } : null,
  }
})
