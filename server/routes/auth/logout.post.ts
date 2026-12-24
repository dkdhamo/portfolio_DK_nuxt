import { validWrite } from '../../database/admin-policy'

// POST with a same-origin check, so another site cannot sign the owner out.
export default defineEventHandler(async event => {
  if (!validWrite('POST', getRequestHeader(event, 'host'), getRequestHeader(event, 'origin'),
    getRequestHeader(event, 'sec-fetch-site'), getRequestHeader(event, 'content-type'))) {
    throw createError({ statusCode: 403, statusMessage: 'Same-origin request required' })
  }
  await clearUserSession(event)
  return { success: true }
})
