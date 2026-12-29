/** The complete profile for the admin, with the second email. */
export default defineEventHandler(async event => {
  await requireAdmin(event)
  return fullProfile()
})
