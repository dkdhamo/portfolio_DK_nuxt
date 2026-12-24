import { eq } from 'drizzle-orm'
import { useDb } from '../../../../database/client'

export default defineEventHandler(async event => {
  await requireAdmin(event)
  const kind = entryKind(getRouterParam(event, 'kind'))
  const table = entryTable(kind)
  const [row] = await useDb().update(table).set(entryValues(kind, await readBody(event)))
    .where(eq(table.id, studioId(getRouterParam(event, 'id')))).returning()
  if (!row) throw createError({ statusCode: 404, statusMessage: 'This entry was already deleted' })
  return row
})
