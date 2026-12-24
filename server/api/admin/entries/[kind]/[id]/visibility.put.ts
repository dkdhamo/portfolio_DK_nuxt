export default defineEventHandler(async event => {
  await requireAdmin(event)
  const kind = entryKind(getRouterParam(event, 'kind'))
  const body = await readBody(event)
  if (typeof body?.hidden !== 'boolean') throw createError({ statusCode: 400, statusMessage: 'Choose shown or hidden' })
  await setHidden(kind, studioId(getRouterParam(event, 'id')), body.hidden)
  return { success: true }
})
