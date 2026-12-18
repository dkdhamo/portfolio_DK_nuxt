// Public pages use small SVG symbols. Only the back office needs the icon font.
export default defineNuxtPlugin(() => {
  const route = useRoute()
  useHead(() => ({
    link: route.path.startsWith('/admin')
      ? [{ rel: 'stylesheet', href: '/css/font-awesome.min.css' }]
      : [],
  }))
})
