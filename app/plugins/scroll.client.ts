import type { RouterScrollBehavior } from 'vue-router'

/**
 * Links inside a page glide to their part. A page that opens, also with Back and Forward, stands at its place at once.
 * So this is no rule in the style sheet: the browser would glide to the part named in the address, and every later correction would be added to that.
 */
export default defineNuxtPlugin(nuxtApp => {
  const { style } = document.documentElement
  addEventListener('click', event => {
    if (event.target instanceof Element && event.target.closest('a[href^="#"]')) style.scrollBehavior = 'smooth'
  }, { capture: true })
  const router = useRouter()
  router.beforeEach((to, from) => { if (to.path !== from.path) style.scrollBehavior = '' })
  // The router remembers pixels, and with Back it goes to the start of the part in the address. The homepage knows better what the visitor was reading.
  // A new page and a link have no place yet.
  const withPlace = (usual: RouterScrollBehavior | undefined): RouterScrollBehavior => async (to, from, saved) => {
    const position = await usual?.(to, from, saved)
    if (actedEarly()) return false
    const place = position ? placeInHistory() : undefined
    return place ? { left: 0, top: scrollOf(place) ?? saved?.top } : position
  }
  router.options.scrollBehavior = withPlace(router.options.scrollBehavior)
  // Nuxt sets its own rules once more after the first page.
  nuxtApp.hook('app:mounted', () => { router.options.scrollBehavior = withPlace(router.options.scrollBehavior) })
  // To save memory, phones and laptops close a page in the background without a word, and load it again when the visitor returns.
  // Then only the browser knows the place, and it uses it only when this says "auto". On screen the router needs its own rule.
  let own: ScrollRestoration | undefined
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { own = history.scrollRestoration; history.scrollRestoration = 'auto' }
    else if (own) history.scrollRestoration = own
  })
})
