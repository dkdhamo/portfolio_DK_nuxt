/** What visitors may see. The second email is only a fallback, so it stays on the server while there is a public one. */
export default defineEventHandler(async () => {
  const { info, highlights } = await fullProfile()
  return { info: info && { ...info, email: info.contactEmail.trim() ? '' : info.email }, highlights }
})
