/**
 * Decides when 3D may start, for every page.
 * Each page is complete without it, so the engine waits for the first sign of interest,
 * and it respects the visitor's saved choice.
 */
const preference = 'dk-3d', unfinished = 'dk-3d-start'
function read(key: string) { try { return localStorage.getItem(key) } catch { return null } }
function write(key: string, value: string | null) {
  try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value) } catch { /* storage may be blocked */ }
}

/** A new scene is on trial for three seconds. The note saved for that time stays if the browser hangs, crashes or cannot draw. */
let trial: 'running' | 'passed' | 'failed' = 'passed'
/** True for a day after such a trial. Pages then open without 3D, and the switch still starts it. */
function hung() {
  if (trial !== 'passed') return trial === 'failed'
  const age = Date.now() - Number(read(unfinished))
  const [visit] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
  // A young note may belong to another tab that is starting right now. After a reload it comes from this tab, which crashed.
  return age > (visit?.type === 'reload' ? 0 : 5000) && age < 864e5
}
let since = 0, check: ReturnType<typeof setTimeout> | undefined
function judge(passed: boolean) {
  clearTimeout(check)
  if (trial !== 'running') return
  trial = passed ? 'passed' : 'failed'
  if (passed) write(unfinished, null)
}
// The time is up, or the visitor leaves earlier. A page that hung gets here much too late.
const settle = () => judge(Date.now() - since < 8000)

let turn: Promise<unknown> = Promise.resolve()
/** Scenes on one page are built one at a time, in quiet moments, so the page keeps responding. */
export function sceneTurn() {
  clearTimeout(check)
  trial = 'running'
  since = Date.now()
  write(unfinished, String(since))
  addEventListener('pagehide', settle)
  document.addEventListener('visibilitychange', settle)
  return turn = turn.then(() => new Promise<void>(done => {
    const begin = () => {
      clearTimeout(check)
      since = Date.now()
      check = setTimeout(settle, 3000)
      done()
    }
    // Safari has no requestIdleCallback.
    if ('requestIdleCallback' in window) requestIdleCallback(begin, { timeout: 400 })
    else setTimeout(begin, 60)
  }))
}

/** Runs at once, or when the visitor first looks at this tab. */
function whenSeen(run: () => void) {
  if (document.hidden) document.addEventListener('visibilitychange', run, { once: true })
  else run()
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
    write(preference, wanted.value ? 'on' : 'off')
  }
  function fail() {
    judge(false)
    wanted.value = false
    // The visitor asked for 3D and it still does not work, so the switch goes away.
    if (force.value) failed.value = true
  }
  /** The browser can take 3D away and give it back. A scene that never worked does not start again. */
  function taken(away: boolean) {
    if (away) judge(false)
    else if (trial === 'failed') return
    failed.value = false
    wanted.value = !away
  }
  onMounted(() => {
    const saved = read(preference)
    const hints = navigator as Navigator & { connection?: { saveData?: boolean } }
    // Browsers from before 2023 may not know the unit for the height of the scenes. Their pages stay with the pictures.
    if (!CSS.supports('height', '1svh')) failed.value = true
    const light = hints.connection?.saveData || (navigator.hardwareConcurrency || 4) <= 2
    if (failed.value || !enabled() || saved === 'off' || (light && saved !== 'on')) {
      // Nuxt would fetch the engine of the homepage in the next quiet moment (130 KB). This visit goes without it.
      document.querySelector('template[data-nuxt-prefetch]')?.remove()
      return
    }
    force.value = saved === 'on'
    // They switched it on themselves before, so there is nothing to wait for.
    if (force.value) return whenSeen(() => { wanted.value = !hung() })
    const signals = ['pointermove', 'pointerdown', 'touchstart', 'wheel', 'keydown', 'scroll'] as const
    const begin = (event?: Event) => {
      // The 3D switch decides for itself.
      if (event?.target instanceof Element && event.target.closest('[data-3d-switch]')) return
      cancelWait()
      wanted.value = !hung()
    }
    const wait = quiet ? setTimeout(() => whenSeen(begin), 3500) : undefined
    for (const signal of signals) addEventListener(signal, begin, { passive: true })
    cancelWait = () => { clearTimeout(wait); for (const signal of signals) removeEventListener(signal, begin) }
  })
  onBeforeUnmount(() => cancelWait())
  return { wanted, force, failed, toggle, fail, taken }
}
export type Switch3D = ReturnType<typeof use3D>
export const switch3DKey: InjectionKey<Switch3D> = Symbol('3d')
