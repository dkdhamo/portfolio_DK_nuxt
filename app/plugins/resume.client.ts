/**
 * Apps such as LinkedIn open links in a window of their own. On Android such a window cannot show a PDF by itself:
 * some apps pass it on, in others nothing happens after the press. Then a few words help.
 */
export default defineNuxtPlugin(() => {
  if (!/Android.*(; wv\)|LinkedInApp|FBAN|FBAV|Instagram)/.test(navigator.userAgent)) return
  const { show } = useToast()
  document.addEventListener('click', event => {
    const link = (event.target as Element).closest('a')
    if (!link || !/\.pdf$|\/resume$/.test(link.pathname)) return
    setTimeout(() => {
      if (document.visibilityState === 'visible') show('If the resume does not open in this app, open this page in your browser. The About page has the same content.', 'info', 12_000)
    }, 1500)
  })
})
