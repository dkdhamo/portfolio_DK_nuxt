import { eq } from 'drizzle-orm'
import { useDb } from '../../../database/client'
import { files } from '../../../database/schema'

export default defineEventHandler(async event => {
  await requireAdmin(event)
  const id = studioId(getRouterParam(event, 'id'))
  if ((await fileUsage())(`/api/files/${id}.pdf`).length) throw createError({ statusCode: 409, statusMessage: 'This is your current resume. Choose another one first' })
  await useDb().delete(files).where(eq(files.id, id))
  return { success: true }
})
