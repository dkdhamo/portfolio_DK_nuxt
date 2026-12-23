<template>
  <div class="model-view" :class="{ ready }" aria-hidden="true" @pointermove="move" @pointerleave="leave" @pointerdown="down" @click.capture="click" @dragstart.prevent>
    <img :src="'/img/world/model-' + model + '.webp'" alt="" width="640" height="520" :loading="eager ? 'eager' : 'lazy'" decoding="async" />
    <canvas ref="surface" />
  </div>
</template>

<script setup lang="ts">
import type { ProjectModel } from '#shared/projectMeta'
import type { View } from '~/world/viewer'

const props = defineProps<{ model: ProjectModel; eager?: boolean }>()
const control = inject(switch3DKey)!
const surface = ref<HTMLCanvasElement>()
const ready = ref(false)
let view: View | undefined
let gone = false
let near = false
let watcher: IntersectionObserver | undefined

async function start() {
  if (view || !near || !control.wanted.value) return
  try {
    const [{ createView }, { modelScenery }] = await Promise.all([import('~/world/viewer'), import('~/world/scenery')])
    await sceneTurn()
    if (gone || view || !near || !control.wanted.value) return
    view = createView({
      canvas: surface.value!, scenery: modelScenery(props.model, modelTones[props.model]),
      reduced: matchMedia('(prefers-reduced-motion: reduce)').matches, force: control.force.value,
    })
    ready.value = true
  } catch { control.fail() }
}
function stop() { view?.dispose(); view = undefined; ready.value = false }

let held: { start: number; last: number; moved: boolean } | undefined
function down(e: PointerEvent) { if (view && !e.button) held = { start: e.clientX, last: e.clientX, moved: false } }
function move(e: PointerEvent) {
  if (!view) return
  if (held && e.buttons) {
    if (Math.abs(e.clientX - held.start) > 6) held.moved = true
    if (held.moved) view.drag((e.clientX - held.last) * .01)
    held.last = e.clientX
  }
  if (e.pointerType === 'mouse') view.point(e.clientX, e.clientY)
}
function leave() { view?.leave() }
/** Turning the model must not open the link it sits in. */
function click(e: MouseEvent) {
  if (held?.moved) { e.preventDefault(); e.stopPropagation() }
  held = undefined
}
watch(control.wanted, wanted => { if (wanted) start(); else stop() })
onMounted(() => {
  watcher = new IntersectionObserver(entries => { near = entries.at(-1)!.isIntersecting; if (near) start() }, { rootMargin: '200px' })
  watcher.observe(surface.value!)
})
onBeforeUnmount(() => { gone = true; watcher?.disconnect(); stop() })
</script>

<style scoped>
.model-view { position: relative; touch-action: pan-y; cursor: grab; user-select: none; }
.model-view:active { cursor: grabbing; }
img, canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
img { object-fit: contain; }
.ready img { visibility: hidden; }
</style>
