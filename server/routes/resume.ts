/** A short address that always opens the current resume, also for links that were shared long ago. */
export default defineEventHandler(async event => {
  const current = await currentResume(event)
  setResponseHeader(event, 'X-Robots-Tag', 'noindex')
  cacheReal(event, 'public, max-age=0, s-maxage=60')
  return sendRedirect(event, current, 302)
})
