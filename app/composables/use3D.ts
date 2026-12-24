/**
 * Decides when 3D may start, for every page.
 * Each page is complete without it, so the engine waits for the first sign of interest,
 * and it respects the visitor's saved choice.
 */
const preference = 'dk-3d'
function savedChoice() { try { return localStorage.getItem(preference) } catch { return null } }

let turn: Promise<unknown> = Promise.resolve()
/** Scenes on one page are built one at a time, in quiet moments, so the page keeps responding. */
export function sceneTurn() {
  return turn = turn.then(() => new Promise<void>(done => {
    // Safari has no requestIdleCallback.
    if ('requestIdleCallback' in window) requestIdleCallback(() => done(), { timeout: 400 })
    else setTimeout(done, 60)
  }))
}

/** With `quiet` 3D also starts by itself once the page has been still for a moment. */
export function use3D(enabled: () => boolean = () => true, { quiet = false } = {}) {
  const wanted = ref(false)
  /** The visitor asked for 3D, so slower drawing is acceptable. */
  const force = ref(false)
  const failed = ref(false)
  let cancelWait = () => {}

  function toggle() {
    cancelWait()
    force.value = wanted.value = !wanted.value
    try { localStorage.setItem(preference, wanted.value ? 'on' : 'off') } catch { /* storage may be blocked */ }
  }
  function fail() {
    wanted.value = false
    // The visitor asked for 3D and it still does not work, so the switch goes away.
    if (force.value) failed.value = true
  }
  onMounted(() => {
    const saved = savedChoice()
    const hints = navigator as Navigator & { connection?: { saveData?: boolean } }
    if (!enabled() || saved === 'off') return
    force.value = saved === 'on'
    if (saved !== 'on' && (hints.connection?.saveData || (navigator.hardwareConcurrency || 4) <= 2)) return
    // They switched it on themselves before, so there is nothing to wait for.
    if (force.value) { wanted.value = true; return }
    const signals = ['pointermove', 'pointerdown', 'touchstart', 'wheel', 'keydown', 'scroll'] as const
    const begin = (event?: Event) => {
      // The 3D switch decides for itself.
      if (event?.target instanceof Element && event.target.closest('[data-3d-switch]')) return
      cancelWait()
      wanted.value = true
    }
    const wait = quiet ? setTimeout(() => begin(), 3500) : undefined
    for (const signal of signals) addEventListener(signal, begin, { passive: true })
    cancelWait = () => { clearTimeout(wait); for (const signal of signals) removeEventListener(signal, begin) }
  })
  onBeforeUnmount(() => cancelWait())
  return { wanted, force, failed, toggle, fail }
}
export type Switch3D = ReturnType<typeof use3D>
export const switch3DKey: InjectionKey<Switch3D> = Symbol('3d')
