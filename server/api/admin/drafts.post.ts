import { useDb } from '../../database/client'
import { drafts } from '../../database/schema'

export default defineEventHandler(async event => {
  const user = await requireAdmin(event)
  const body = await readBody(event)
  if (!body || typeof body.scope !== 'string' || !/^(home|personal|project-(new|[1-9]\d*)|experience-\d+|skill-\d+|highlight-\d+)$/.test(body.scope) ||
    !body.content || typeof body.content !== 'object' || Array.isArray(body.content) || JSON.stringify(body.content).length > 65000)
    throw createError({statusCode:400,statusMessage:'Invalid draft'})
  await useDb().insert(drafts).values({scope:body.scope, content:body.content, author:user.login, saved:Date.now()})
  return {success:true}
})
