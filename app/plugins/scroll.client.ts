/** Links inside a page glide to their part. A page that opens, also with Back and Forward, stands at its place at once. */
export default defineNuxtPlugin(() => {
  const { style } = document.documentElement
  style.scrollBehavior = 'auto'
  addEventListener('click', event => {
    if (event.target instanceof Element && event.target.closest('a[href^="#"]')) style.scrollBehavior = ''
  }, { capture: true })
  useRouter().beforeEach((to, from) => { if (to.path !== from.path) style.scrollBehavior = 'auto' })
})
