export default defineEventHandler(async event => {
  await requireAdmin(event)
  return recentDrafts(String(getQuery(event).scope ?? ''))
})
