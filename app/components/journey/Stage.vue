<template>
  <div class="stage" :class="{ on: journey.live.value }" aria-hidden="true">
    <canvas ref="surface" @pointerdown="down" @pointerup="up" @pointercancel="held = undefined" @pointerleave="world?.leave()" />
    <div ref="tags" class="tags" />
  </div>
</template>

<script setup lang="ts">
import type { Act, Content } from '~/world/stations'
import type { World } from '~/world/world'

const props = defineProps<{ stops: string[]; content: Omit<Content, 'chosen' | 'bulk' | 'pool' | 'crowd' | 'lookup' | 'step'>; wanted: boolean; force: boolean }>()
const emit = defineEmits<{ act: [act: Act]; failed: []; taken: [away: boolean] }>()
const journey = useJourney()
const surface = ref<HTMLCanvasElement>()
const tags = ref<HTMLElement>()
let world: World | undefined
let tops: number[] = []
let sizes: ResizeObserver | undefined
let motion: MediaQueryList | undefined
const hands = ['wheel', 'touchstart', 'keydown']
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
  // Older Safari does not say when scrolling ends, so a pause has to do.
  if (event && journey.heading && !('onscrollend' in window)) { clearTimeout(arrival); arrival = setTimeout(arrive, 700) }
}
/** An address with a stop, or a link inside the page, starts a scroll. It ends at that stop, or when the visitor takes over. */
function depart(event?: Event) {
  const link = event?.type === 'click' && event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href^="#"]') : null
  if (link || event?.type !== 'click') journey.heading = (link ?? location).hash.slice(1)
}
function arrive() {
  const goal = journey.heading ? document.getElementById(journey.heading) : null
  // One scroll may replace another on the way, so its end alone does not count. The last stop can lie lower than the page can scroll.
  const left = goal ? goal.getBoundingClientRect().top - (parseFloat(getComputedStyle(goal).scrollMarginTop) || 0) : 0
  if (Math.abs(left) < 3 || (left > 0 && scrollY + innerHeight > document.documentElement.scrollHeight - 3)) journey.heading = ''
}
function takeOver() { journey.heading = '' }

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
  if (!panel && !goal) return
  if (goal || !panel) {
    goal?.scrollIntoView({ behavior: 'instant' })
    // A scroll that was still running can push the page a little further, so this looks once more.
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
    if (journey.heading) goal?.scrollIntoView({ behavior: 'instant' })
    return
  }
  const moved = panel.getBoundingClientRect().top - before
  if (Math.abs(moved) > 1) scrollBy({ top: moved, behavior: 'instant' })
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
  for (const start of ['click', 'hashchange']) addEventListener(start, depart)
  addEventListener('scrollend', arrive)
  for (const hand of hands) addEventListener(hand, takeOver, { passive: true })
  addEventListener('scroll', follow, { passive: true })
  addEventListener('pointermove', move, { passive: true })
  document.addEventListener('visibilitychange', visibility)
  addEventListener('resize', fit)
  surface.value!.addEventListener('webglcontextlost', lost)
  surface.value!.addEventListener('webglcontextrestored', returned)
  sizes = new ResizeObserver(measure)
  sizes.observe(document.body)
  measure()
  start()
})
onBeforeUnmount(() => {
  gone = true
  sizes?.disconnect()
  motion?.removeEventListener('change', calmer)
  clearTimeout(arrival)
  for (const start of ['click', 'hashchange']) removeEventListener(start, depart)
  removeEventListener('scrollend', arrive)
  for (const hand of hands) removeEventListener(hand, takeOver)
  removeEventListener('scroll', follow)
  removeEventListener('pointermove', move)
  document.removeEventListener('visibilitychange', visibility)
  removeEventListener('resize', fit)
  surface.value?.removeEventListener('webglcontextlost', lost)
  surface.value?.removeEventListener('webglcontextrestored', returned)
  stop()
  journey.sleep()
})
</script>
