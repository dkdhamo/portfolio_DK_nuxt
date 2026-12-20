export default defineEventHandler(async event => {
  const owner = await requireAdmin(event)
  return publishProject(await readBody(event), owner.login, studioId(getRouterParam(event, 'id')))
})
