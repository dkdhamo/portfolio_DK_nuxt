export default defineEventHandler(async event => {
  await requireAdmin(event)
  await saveOrder(entryTable(entryKind(getRouterParam(event, 'kind'))), entryIds(await readBody(event)))
  return { success: true }
})
