import { useDb } from '../../../database/client'
import { presentations, projects } from '../../../database/schema'
import { eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const id = studioId(getRouterParam(event, 'id'))
  const db = useDb()
  await db.delete(projects).where(eq(projects.id, id))
  // Its search and 3D settings go too, also on a database that does not do this by itself.
  await db.delete(presentations).where(eq(presentations.projectId, id)).catch(error => { if (!missingTable(error)) throw error })
  return { success: true }
})
