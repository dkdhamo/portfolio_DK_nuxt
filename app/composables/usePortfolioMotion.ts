// Animate once on entry. Content is always visible before hydration and on fallback browsers.
const targets = [
  '.outcomes details', '.stories article', '.build-demo', '#retrieval legend',
  '.background li', '.connect', '.study .columns section',
  '.study aside', '.cs-next', '.highlight', '.skill-group-title', '.skill-tags',
  '.resume-box li', '.contactform .row > div', '.site-footer__inner',
].join(',')

export function usePortfolioMotion() {
  if (import.meta.server) return
  const nuxt = useNuxtApp()
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
  const seen = new WeakSet<Element>()
  const running = new Set<Animation>()
  let observer: IntersectionObserver | undefined
  let frame = 0

  function animate(node: Element, index: number) {
    if (reduce.matches || node.matches(':focus-within, :target') || !node.animate) return
    const animation = node.animate([
      { opacity: .46, translate: '0 14px' },
      { opacity: 1, translate: '0 0' },
    ], { duration: 460, delay: Math.min(index, 3) * 54, fill: 'backwards', easing: 'cubic-bezier(.18,.75,.25,1)' })
    running.add(animation)
    animation.onfinish = animation.oncancel = () => { running.delete(animation) }
  }
  function stop() {
    cancelAnimationFrame(frame)
    observer?.disconnect()
    observer = undefined
    for (const animation of running) animation.cancel()
    running.clear()
  }
  function refresh() {
    stop()
    if (reduce.matches || !('IntersectionObserver' in window)) return
    frame = requestAnimationFrame(() => {
      observer = new IntersectionObserver((entries, source) => {
        if (source !== observer || reduce.matches) return
        let index = 0
        for (const entry of entries) {
          if (!entry.isIntersecting || seen.has(entry.target)) continue
          seen.add(entry.target)
          observer?.unobserve(entry.target)
          animate(entry.target, index++)
        }
      }, { rootMargin: '0px 0px -4% 0px' })
      document.querySelectorAll('.public-site').forEach(root => {
        root.querySelectorAll(targets).forEach(node => {
          if (!seen.has(node)) observer?.observe(node)
        })
      })
    })
  }
  const unsubscribe = nuxt.hook('page:finish', refresh)
  onMounted(() => {
    refresh()
    reduce.addEventListener('change', refresh)
  })
  onBeforeUnmount(() => {
    stop()
    unsubscribe()
    reduce.removeEventListener('change', refresh)
  })
}
