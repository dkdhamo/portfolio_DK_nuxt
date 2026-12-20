// The landing page uses its own layout. Preserve the legacy grid on the
// routes that use it and keep it loaded through client-side transitions.
export default defineNuxtPlugin(() => {
  const route = useRoute()
  const needsGrid = ref(route.path !== '/')
  watch(() => route.path, path => { if (path !== '/') needsGrid.value = true })
  useHead(() => ({
    link: needsGrid.value ? [{ rel: 'stylesheet', href: '/css/bootstrap.min.css', tagPriority: 'high' as const }] : [],
  }))
})
