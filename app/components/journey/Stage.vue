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
const emit = defineEmits<{ act: [act: Act]; failed: [] }>()
const journey = useJourney()
const surface = ref<HTMLCanvasElement>()
const tags = ref<HTMLElement>()
let world: World | undefined
let tops: number[] = []
let sizes: ResizeObserver | undefined
let motion: MediaQueryList | undefined
let gone = false
let starting = false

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
}

/** Phones close the gaps kept for still pictures once 3D runs. This holds the text being read in place. */
async function keepPlace(change: () => void) {
  const panel = scrollY > 0 ? document.querySelector('#' + CSS.escape(journey.current.value) + ' .panel') : null
  const before = panel?.getBoundingClientRect().top ?? 0
  change()
  if (!panel) return
  await nextTick()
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
function lost(e: Event) { e.preventDefault(); stop(); emit('failed') }

// Safari has no requestIdleCallback.
const idle = (run: () => void) => 'requestIdleCallback' in window ? requestIdleCallback(run, { timeout: 400 }) : setTimeout(run, 60)

/** Builds the next few stops while the visitor reads. */
const ahead = () => { if (world?.prepare()) idle(ahead) }
watch(journey.current, () => { if (world) idle(ahead) })

async function start() {
  if (world || starting || gone || !props.wanted) return
  starting = true
  try {
    const { createWorld } = await import('~/world/world')
    // Give the browser a pause between loading the engine and building the scene.
    await new Promise(done => idle(done as () => void))
    if (gone || !props.wanted) return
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
    idle(ahead)
  } catch {
    emit('failed')
  } finally { starting = false }
}
function stop() {
  if (gone) journey.attach(undefined)
  else keepPlace(() => journey.attach(undefined))
  world?.dispose()
  world = undefined
}
watch(() => props.wanted, wanted => { if (wanted) start(); else stop() })
const { theme } = useSiteLayout()
watch(() => JSON.stringify([theme.value, props.stops]), () => { if (world) { stop(); start() } }, { flush: 'post' })
onMounted(() => {
  motion = matchMedia('(prefers-reduced-motion: reduce)')
  journey.reduced.value = motion.matches
  motion.addEventListener('change', () => { journey.reduced.value = motion!.matches; if (world) { stop(); start() } })
  addEventListener('scroll', follow, { passive: true })
  addEventListener('pointermove', move, { passive: true })
  document.addEventListener('visibilitychange', visibility)
  surface.value!.addEventListener('webglcontextlost', lost)
  sizes = new ResizeObserver(measure)
  sizes.observe(document.body)
  measure()
  start()
})
onBeforeUnmount(() => {
  gone = true
  sizes?.disconnect()
  removeEventListener('scroll', follow)
  removeEventListener('pointermove', move)
  document.removeEventListener('visibilitychange', visibility)
  surface.value?.removeEventListener('webglcontextlost', lost)
  stop()
  journey.sleep()
})
</script>
