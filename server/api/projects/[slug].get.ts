import { useDb } from '../../database/client'
import { publicStudy, renamedTo } from '../../database/public-projects'
import { projectMeta } from '../../../shared/projectMeta'

export default defineEventHandler(async (event) => {
  const asked = getRouterParam(event, 'slug')!, study = (slug: string) => publicStudy(useDb(), slug, publicEntries('experience'))
  // An old name finds the project too. The page then sends the visitor to its present address.
  const project = await study(asked) ?? await renamedTo(useDb(), asked).then(name => name ? study(name) : null, error => { if (missingTable(error)) return null; throw error })
  if (!project) throw createError({ statusCode: 404, statusMessage: 'Project not found' })
  const [full, next] = await attachPresentation([project, ...(project.next ? [project.next] : [])] as { id: number }[]) as any[]
  return {
    ...(full as typeof project & { presentation: import('../../../shared/publishing').Presentation | null }),
    next: next ? { slug: next.slug as string, title: next.title as string, model: projectMeta(next.slug, '', next.presentation).model } : null,
  }
})
