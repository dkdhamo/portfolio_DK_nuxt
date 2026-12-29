/** A line at the top of the window while the next page is on its way. On a fast line it does not appear. */
export default defineNuxtPlugin(nuxtApp => {
  const { classList } = document.documentElement
  let wait: ReturnType<typeof setTimeout> | undefined
  // The project filter and links to a part of the page stay on the same path, and nothing has to be loaded.
  useRouter().beforeEach((to, from) => {
    if (to.path !== from.path && !nuxtApp.isHydrating) wait ??= setTimeout(() => classList.add('loading'), 200)
  })
  nuxtApp.hook('page:loading:end', () => {
    clearTimeout(wait)
    wait = undefined
    classList.remove('loading')
  })
})
