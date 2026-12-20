import { useDb } from '../../database/client'
import { publicStudy } from '../../database/public-projects'

export default defineEventHandler(async (event) => {
  const project = await publicStudy(useDb(), getRouterParam(event, 'slug')!)
  if (!project) throw createError({ statusCode: 404, statusMessage: 'Project not found' })
  return (await attachPresentation([project]))[0]!
})
