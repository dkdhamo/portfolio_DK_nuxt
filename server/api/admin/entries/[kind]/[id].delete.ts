import { eq } from 'drizzle-orm'
import { useDb } from '../../../../database/client'

export default defineEventHandler(async event => {
  await requireAdmin(event)
  const kind = entryKind(getRouterParam(event, 'kind'))
  const id = studioId(getRouterParam(event, 'id'))
  const table = entryTable(kind)
  await useDb().delete(table).where(eq(table.id, id))
  await setHidden(kind, id, false).catch(() => { /* nothing was hidden */ })
  return { success: true }
})
