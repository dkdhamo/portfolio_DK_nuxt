/** A short address that always opens the current resume, also for links that were shared long ago. */
export default defineEventHandler(async event => {
  const current = await currentResume()
  setResponseHeaders(event, { 'Cache-Control': 'public, max-age=0, s-maxage=60', 'X-Robots-Tag': 'noindex' })
  return sendRedirect(event, current, 302)
})
