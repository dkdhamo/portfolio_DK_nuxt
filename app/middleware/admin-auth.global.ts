export default defineNuxtRouteMiddleware(async (to) => {
  if (!to.path.startsWith('/admin')) return

  const { ready, loggedIn, fetch } = useUserSession()
  if (!ready.value) await fetch()
  if (to.path !== '/admin/login' && !loggedIn.value) return navigateTo('/admin/login')
})
