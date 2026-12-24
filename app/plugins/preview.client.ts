/**
 * Lets the admin show unsaved edits on the real page, inside a frame.
 * It listens only to a parent window of this same site.
 */
export default defineNuxtPlugin(app => {
  if (window.parent === window || !new URLSearchParams(location.search).has('preview')) return
  addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== window.parent || event.data?.type !== 'dk-preview') return
    app.runWithContext(() => {
      for (const [key, value] of Object.entries(event.data.content as Record<string, unknown>)) useNuxtData(key).data.value = value
    })
  })
  app.hook('app:suspense:resolve', () => window.parent.postMessage({ type: 'dk-preview-ready' }, location.origin))
})
