import type { H3Event } from 'h3'
import { allowedAdmin, validWrite } from '../database/admin-policy'

export async function requireAdmin(event: H3Event) {
  const session = await requireUserSession(event)
  const { adminGithubLogin } = useRuntimeConfig(event)
  const local = import.meta.dev && event.context.localAdminAllowed === true
  if (!allowedAdmin(session.user.login, adminGithubLogin, local)) {
    throw createError({ statusCode: 403, statusMessage: 'Admin access required' })
  }
  if (!['GET', 'HEAD'].includes(event.method) && !validWrite(
    event.method, getRequestHeader(event, 'host'), getRequestHeader(event, 'origin'),
    getRequestHeader(event, 'sec-fetch-site'), getRequestHeader(event, 'content-type'),
  )) throw createError({ statusCode: 403, statusMessage: 'Same-origin admin request required' })
  return session.user
}
