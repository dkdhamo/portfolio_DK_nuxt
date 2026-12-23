import { useDb } from '../../../../database/client'

export default defineEventHandler(async event => {
  await requireAdmin(event)
  const kind = entryKind(getRouterParam(event, 'kind'))
  const table = entryTable(kind)
  const [row] = await useDb().insert(table).values({ ...entryValues(kind, await readBody(event)), sortOrder: nextOrder(table) }).returning()
  return row
})
