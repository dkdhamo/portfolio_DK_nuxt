// The shortcut is opt-in and scoped to a loopback-only development server.
export default defineEventHandler(async (event) => {
  if (!import.meta.dev || process.env.LOCAL_ADMIN_LOGIN !== 'true') return
  const config = useRuntimeConfig(event)
  if (config.tursoUrl !== 'file:.data/local.db' || config.tursoToken || config.resendApiKey) return

  const loopback = ['127.0.0.1', '::1', '::ffff:127.0.0.1']
  const socket = event.node.req.socket
  if (!loopback.includes(socket.remoteAddress ?? '') || !loopback.includes(socket.localAddress ?? '')) return
  if (!/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(getRequestHeader(event, 'host') || '')) return
  if (getRequestHeader(event, 'forwarded') || getRequestHeader(event, 'x-forwarded-for')) return
  if (getRequestHeader(event, 'sec-fetch-site') === 'cross-site') return

  event.context.localAdminAllowed = true
  const session = await getUserSession(event)
  if (!session.user) {
    await setUserSession(event, {
      user: { login: 'local-dev', name: 'Local Dev', avatar: '' },
    })
  }
})
