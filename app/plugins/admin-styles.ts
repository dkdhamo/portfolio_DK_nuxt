// Only the back office uses the grid stylesheet and the icon font.
export default defineNuxtPlugin(() => {
  const route = useRoute()
  useHead(() => ({
    link: route.path.startsWith('/admin') ? [
      { rel: 'stylesheet', href: '/css/bootstrap.min.css', tagPriority: 'high' as const },
      { rel: 'stylesheet', href: '/css/font-awesome.min.css' },
    ] : [],
  }))
})
