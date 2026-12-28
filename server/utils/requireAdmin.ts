import type { H3Event } from 'h3'
import { allowedAdmin, validWrite } from '../database/admin-policy'

const windows = new Map<string, { until: number; count: number }>()

/**
 * Whether the owner makes this request, for answers that also exist for visitors.
 * Without the cookie nobody is asked: looking for a session would start one, and visitors get no cookie.
 */
export async function signedIn(event: H3Event) {
  return !!getCookie(event, 'nuxt-session') && !!(await getUserSession(event)).user
}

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
  if (!['GET','HEAD'].includes(event.method)) {
    const now = Date.now()
    const key = session.user.login
    let current = windows.get(key)
    if (!current || current.until <= now) {
      current = { until: now + 60000, count: 0 }
      windows.set(key,current)
    }
    if (++current.count > 60) throw createError({statusCode:429,statusMessage:'Please wait before saving again'})
    const limit = { '/api/admin/media': 3000000, '/api/admin/files': 4300000 }[getRequestURL(event).pathname] ?? 300000
    if (Number(getRequestHeader(event, 'content-length')) > limit) throw createError({statusCode:413})
    event.context.studioActor = key
  }
  return session.user
}
