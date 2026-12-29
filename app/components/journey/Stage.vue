<template>
  <div class="stage" :class="{ on: journey.live.value }" aria-hidden="true">
    <canvas ref="surface" @pointerdown="down" @pointerup="up" @pointercancel="held = undefined" @pointerleave="world?.leave()" />
    <div ref="tags" class="tags" />
  </div>
</template>

<script setup lang="ts">
import type { Act, Content } from '~/world/stations'
import type { World } from '~/world/world'
import type { Place } from '~/utils/place'

const props = defineProps<{ stops: string[]; content: Omit<Content, 'chosen' | 'bulk' | 'pool' | 'crowd' | 'lookup' | 'step'>; wanted: boolean; force: boolean }>()
const emit = defineEmits<{ act: [act: Act]; failed: []; taken: [away: boolean] }>()
const journey = useJourney()
const surface = ref<HTMLCanvasElement>()
const tags = ref<HTMLElement>()
let world: World | undefined
let tops: number[] = []
let sizes: ResizeObserver | undefined
let motion: MediaQueryList | undefined
const hands = ['wheel', 'touchstart', 'mousedown', 'keydown']
let gone = false
let starting = false
let arrival: ReturnType<typeof setTimeout> | undefined

function measure() {
  tops = props.stops.map(name => {
    const node = document.getElementById(name)
    return node ? node.getBoundingClientRect().top + scrollY : 0
  })
  world?.resize()
  follow()
}
/** Position 2.4 means 40% of the way from the third stop to the fourth. */
function follow(event?: Event) {
  settle()
  // On phones the scene is a band at the top, and the text scrolls below it.
  const area = surface.value?.getBoundingClientRect(), band = area && area.height < innerHeight * .6 ? area.bottom : 0
  // There, a stop keeps its scene until the next one fills a good part of the screen, so its controls stay useful.
  const reach = (innerHeight - band) * (band ? .6 : 1)
  let place = 0
  for (let i = 1; i < tops.length; i++) {
    const travel = 1 - (tops[i]! - scrollY - band) / reach
    if (travel <= 0) break
    place = i - 1 + Math.min(1, travel)
  }
  journey.current.value = props.stops[Math.min(props.stops.length - 1, Math.floor(place + .45))]!
  if (world) world.target = place
  if (event) journey.wake()
  else journey.draw()
  // After a correction of its own, the page waits a moment longer: the rest of the old scroll can still push it.
  if (journey.heading) { if (!holding() && there()) finish(); else if (event) rest() }
  if (event && !holding()) { clearTimeout(pause); pause = setTimeout(remember, 150) }
}

/** What the visitor reads. A turned phone or a new window size moves everything above it, and Chrome on phones even goes to the top. */
let reading: Place | undefined
/** How far down the page that stop began. */
let began = 0
let pause: ReturnType<typeof setTimeout> | undefined
let turned = -1e3
let later: ReturnType<typeof setTimeout>[] = []
const holding = () => performance.now() - turned < 500
const beginning = () => { const stop = reading && document.getElementById(reading.stop); return stop ? stop.getBoundingClientRect().top + scrollY : began }
function remember() {
  // When nobody has scrolled since hold(), the place is still the same one.
  keepReading(reading && Math.abs(scrollY - reading.scroll) < 2 ? reading : findPlace(props.stops))
}
function keepReading(place: Place | undefined) {
  reading = place && { ...place, chosen: journey.chosen.value }
  began = beginning()
  if (reading) keepInHistory(reading)
}
function hold() {
  const goal = journey.heading && document.getElementById(journey.heading)
  if (goal) { goal.scrollIntoView({ behavior: 'instant' }); rest() }
  if (reading) reading = fitPlace(reading)
  const top = reading && !goal ? scrollOf(reading) : undefined
  if (top !== undefined) scrollTo({ top, behavior: 'instant' })
  if (reading) Object.assign(reading, { scroll: scrollY, page: document.documentElement.scrollHeight })
  began = beginning()
}
/** Safari can report the new size before it moves anything, so every event that may follow a turn asks this. */
function settle() {
  if (!reading || reading.size === windowSize() || Math.abs(beginning() - began) < 3) return
  const [width, height] = reading.size.split(' ').map(Number) as [number, number]
  // The bars of a phone's browser come and go. And while someone writes, the browser keeps the field in view.
  if (width === innerWidth && Math.abs(height - innerHeight) < 160 && matchMedia('(pointer: coarse)').matches) return
  if (document.activeElement?.matches('input:not([type=range]), textarea')) return
  holdFirmly()
}
/** Some browsers move the page once more after a turn or a reload. */
function holdFirmly() {
  clearTimeout(pause)
  release()
  turned = performance.now()
  hold()
  later = [60, 400].map(wait => setTimeout(hold, wait))
}
function release() {
  turned = -1e3
  for (const timer of later) clearTimeout(timer)
  removeEventListener('load', holdFirmly)
}
function resized(event: Event) {
  // Chrome on phones announces a turn before it changes anything. This is the last look at the right place.
  if (event.type === 'orientationchange' && reading?.size === windowSize()) remember()
  settle()
  fit()
}
/** An address with a stop, or a link inside the page, starts a scroll. It ends at that stop, or when the visitor takes over. */
function depart(event?: Event) {
  // The last look before a link leads away.
  if (event?.type === 'click') remember()
  const link = event?.type === 'click' && event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href^="#"]') : null
  if (event?.type === 'click' && !link) return
  // With Back and Forward inside the page, the router goes to the remembered place.
  if (event?.type === 'hashchange' && placeInHistory()) return
  journey.heading = (link ?? location).hash.slice(1)
  rest(700)
}
/** Is the page at the stop it was going to? The last one can lie lower than the page can scroll. */
function there() {
  const goal = document.getElementById(journey.heading)
  if (!goal) return true
  const left = goal.getBoundingClientRect().top - (parseFloat(getComputedStyle(goal).scrollMarginTop) || 0)
  return Math.abs(left) < 3 || (left > 0 && scrollY + innerHeight > document.documentElement.scrollHeight - 3)
}
function rest(wait = 250) { clearTimeout(arrival); arrival = setTimeout(arrive, wait) }
let tries = 0
function finish() { journey.heading = ''; tries = 0 }
/** The page has come to rest. A scroll can break off or end too far, for example when 3D changes the page on the way. */
function arrive() {
  if (!journey.heading) return
  if (tries++ < 4 && !there()) { document.getElementById(journey.heading)!.scrollIntoView({ behavior: 'instant' }); return rest() }
  finish()
  remember()
}
function takeOver() { finish(); release() }

/** Phones close the gaps kept for still pictures once 3D runs. This holds the text being read in place, and a link still on its way reaches its stop. */
async function keepPlace(change: () => void) {
  // The page may have moved without a scroll event yet.
  measure()
  const goal = journey.heading ? document.getElementById(journey.heading) : null
  const panel = scrollY > 0 ? document.querySelector('#' + CSS.escape(journey.current.value) + ' .panel') : null
  const before = panel?.getBoundingClientRect().top ?? 0
  change()
  await nextTick()
  world?.resize()
  // Soon after a turn, Back or a reload, the remembered place counts. The one on the screen may still be wrong.
  if (reading && holding()) return hold()
  if (!panel && !goal) return
  if (goal || !panel) {
    turned = performance.now()
    goal?.scrollIntoView({ behavior: 'instant' })
    rest()
    // A scroll that was still running can push the page a little further, so this looks once more.
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
    if (journey.heading) goal?.scrollIntoView({ behavior: 'instant' })
    return
  }
  const moved = panel.getBoundingClientRect().top - before
  if (Math.abs(moved) > 1) scrollBy({ top: moved, behavior: 'instant' })
  keepReading(findPlace(props.stops))
}

let held: { x: number; y: number; last: number; turned: number; moved: boolean } | undefined
function down(e: PointerEvent) {
  if (!e.isPrimary || e.button) return
  held = { x: e.clientX, y: e.clientY, last: e.clientX, turned: e.clientX, moved: false }
}
function up(e: PointerEvent) {
  if (held && !held.moved) world?.click(e.clientX, e.clientY)
  held = undefined
  journey.wake()
}
function move(e: PointerEvent) {
  if (!world) return
  if (held) {
    if (Math.hypot(e.clientX - held.x, e.clientY - held.y) > 6) held.moved = true
    if (held.moved) { world.drag((e.clientX - held.last) * .008); held.last = e.clientX }
    // The projects stand on a wheel, so a swipe brings the next one to the front.
    if (journey.current.value === 'projects' && Math.abs(e.clientX - held.turned) > 56) { emit('act', { name: 'turn', value: e.clientX < held.turned ? 1 : -1 }); held.turned = e.clientX }
  }
  if (e.pointerType === 'mouse') world.point(e.clientX, e.clientY)
  journey.wake()
}
function visibility() { if (document.hidden) journey.sleep(); else journey.wake() }
let away = false
/** Phones take 3D away while another app is open, and give it back later. */
function lost(e: Event) {
  e.preventDefault()
  if (!world) return
  away = true
  stop()
  emit('taken', true)
}
function returned() { if (away) emit('taken', false); away = false }

let building = false
/** Builds the next few stops while the visitor reads. This also puts every stop the visitor reaches on trial. */
async function ahead() {
  if (building) return
  building = true
  try { do await sceneTurn(); while (world?.prepare()) } finally { building = false }
}
watch(journey.current, () => { if (world) ahead() })

/** A small window, such as a split screen or strong zoom, has no room for a scene beside the text. It shows the still pictures. */
const tiny = () => innerWidth < 600 && innerHeight <= 520
function fit() {
  if (!tiny()) start()
  // In some apps the keyboard makes the window short. The scene stays while someone writes.
  else if (world && !document.activeElement?.matches('input, textarea, select')) stop()
}

async function start() {
  if (world || starting || gone || !props.wanted || tiny()) return
  starting = true
  try {
    const { createWorld } = await import('~/world/world')
    // Give the browser a pause between loading the engine and building the scene.
    await sceneTurn()
    if (gone || !props.wanted || tiny()) return
    const hints = navigator as Navigator & { deviceMemory?: number }
    world = createWorld({
      canvas: surface.value!, labels: tags.value!, stops: props.stops, reduced: journey.reduced.value, force: props.force,
      low: (hints.hardwareConcurrency || 4) <= 4 && (hints.deviceMemory ?? 8) <= 4,
      content: { ...props.content, bulk: journey.bulk, pool: journey.pool, crowd: journey.crowd, lookup: journey.lookup, chosen: () => journey.chosen.value, step: slug => journey.steps[slug] ?? 0 }, words: () => journey.words.value,
      onAct: act => emit('act', act),
    })
    await keepPlace(() => journey.attach(world))
    if (!world) return
    measure()
    ahead()
  } catch {
    emit('failed')
  } finally { starting = false }
}
function stop() {
  if (gone) journey.attach(undefined)
  else keepPlace(() => journey.attach(undefined))
  world?.dispose(gone)
  world = undefined
}
watch(() => props.wanted, wanted => { if (wanted) start(); else stop() })
const { theme } = useSiteLayout()
watch(() => JSON.stringify([theme.value, props.stops]), () => { if (world) { stop(); start() } }, { flush: 'post' })
function calmer() { journey.reduced.value = motion!.matches; if (world) { stop(); start() } }
onMounted(() => {
  motion = matchMedia('(prefers-reduced-motion: reduce)')
  journey.reduced.value = motion.matches
  motion.addEventListener('change', calmer)
  depart()
  for (const start of ['click', 'hashchange']) addEventListener(start, depart, true)
  for (const hand of hands) addEventListener(hand, takeOver, { passive: true })
  addEventListener('scroll', follow, { passive: true })
  addEventListener('pointermove', move, { passive: true })
  document.addEventListener('visibilitychange', visibility)
  for (const turn of ['resize', 'orientationchange']) addEventListener(turn, resized)
  surface.value!.addEventListener('webglcontextlost', lost)
  surface.value!.addEventListener('webglcontextrestored', returned)
  sizes = new ResizeObserver(measure)
  sizes.observe(document.body)
  measure()
  // After Back or a reload. The address can still name a stop that the visitor has left long ago, or before this code arrived.
  reading = placeInHistory()
  if (reading || actedEarly()) finish()
  if (reading) {
    holdFirmly()
    // Until everything has loaded, the browser may still set its own number of pixels.
    if (document.readyState !== 'complete') { turned = Infinity; addEventListener('load', holdFirmly, { once: true }) }
  }
  else remember()
  start()
})
onBeforeUnmount(() => {
  gone = true
  sizes?.disconnect()
  motion?.removeEventListener('change', calmer)
  for (const timer of [arrival, pause]) clearTimeout(timer)
  release()
  for (const start of ['click', 'hashchange']) removeEventListener(start, depart, true)
  for (const hand of hands) removeEventListener(hand, takeOver)
  removeEventListener('scroll', follow)
  removeEventListener('pointermove', move)
  document.removeEventListener('visibilitychange', visibility)
  for (const turn of ['resize', 'orientationchange']) removeEventListener(turn, resized)
  surface.value?.removeEventListener('webglcontextlost', lost)
  surface.value?.removeEventListener('webglcontextrestored', returned)
  stop()
  journey.sleep()
})
</script>
