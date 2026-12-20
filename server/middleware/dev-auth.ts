// The shortcut is opt-in and scoped to a loopback-only development server.
export default defineEventHandler(async (event) => {
  if (!import.meta.dev || process.env.LOCAL_ADMIN_LOGIN !== 'true') return
  const config = useRuntimeConfig(event)
  if (config.tursoUrl !== 'file:.data/local.db' || config.tursoToken || config.resendApiKey) return

  const marker = process.env.DK_DEV_ENTRY
  if (!marker || getRequestHeader(event, 'x-dk-dev-entry') !== marker) return

  event.context.localAdminAllowed = true
  const session = await getUserSession(event)
  if (!session.user) {
    await setUserSession(event, {
      user: { login: 'local-dev', name: 'Local Dev', avatar: '' },
    })
  }
})
