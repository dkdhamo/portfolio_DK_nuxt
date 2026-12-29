const pages = /^\/(?:about|contact|portfolio|projects|work|cv|resume|admin)(?:\/[a-z0-9-]*)*$/i, passed = '__isr_route'

/**
 * "/About" leads to "/about". Vercel hands such an address to the function of that page under an internal name
 * and passes the typed address along, so both forms are read here.
 */
export default defineEventHandler(event => {
  if (!/[A-Z]/.test(event.path + (getRequestHeader(event, 'x-now-route-matches') ?? '')) || !['GET', 'HEAD'].includes(event.method)) return
  const [path = '', search = ''] = event.path.split('?', 2), query = new URLSearchParams(search)
  const typed = new URLSearchParams(getRequestHeader(event, 'x-now-route-matches') ?? '').get(passed) ?? query.get(passed) ?? path
  if (typed === typed.toLowerCase() || !pages.test(typed)) return
  query.delete(passed)
  return sendRedirect(event, typed.toLowerCase() + (query.size ? '?' + query : ''), 308)
})
