/**
 * Without a connection only pages that were open before can open again, because their code and content are here.
 * For any other page the browser would show its own error page, and the visitor would lose the one they are reading.
 */
export default defineNuxtPlugin(nuxtApp => {
  const router = useRouter(), { show } = useToast(), opened = new Set<string>()
  let lost = false
  nuxtApp.hook('app:chunkError', () => { lost = true })
  router.afterEach((to, _from, failure) => { if (!failure) opened.add(to.path) })
  router.beforeEach((to, from) => {
    if (!from.matched.length || opened.has(to.path)) return
    if (!navigator.onLine) {
      show('There is no internet connection right now. Please try again when it is back.', 'error', 8000)
      return false
    }
    // Some browsers do not fetch code again that failed to arrive once, so the page opens from scratch.
    if (lost) {
      location.assign(to.fullPath)
      return false
    }
  })
})
