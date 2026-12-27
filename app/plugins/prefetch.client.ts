/** Leaving the site stops the fetching of next pages. Otherwise the browser cuts it off and Nuxt reports an error. */
export default defineNuxtPlugin(app => {
  const stop = () => app._prefetch?.reset()
  addEventListener('pagehide', stop)
  // Firefox and Safari cut it off before that event.
  window.navigation?.addEventListener('navigate', event => { if (!event.destination.sameDocument) stop() })
})
