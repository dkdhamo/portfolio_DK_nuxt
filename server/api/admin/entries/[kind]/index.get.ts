export default defineEventHandler(async event => {
  await requireAdmin(event)
  const kind = entryKind(getRouterParam(event, 'kind'))
  const [rows, skip] = await Promise.all([allEntries(kind), hiddenIds(kind)])
  return rows.map(row => ({ ...row, hidden: skip.has(row.id) }))
})
