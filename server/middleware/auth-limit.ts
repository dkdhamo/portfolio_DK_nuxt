// One sign-in uses two requests (start and callback), so this allows ten attempts.
const limit = createLimiter(20, 600_000)

export default defineEventHandler(event => {
  if (event.path.startsWith('/auth/')) enforceLimit(event, limit, 'Too many sign-in attempts')
})
