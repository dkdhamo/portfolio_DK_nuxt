<template>
  <div class="cover" @pointermove="turn" @pointerleave="rest">
    <StudyFlow :steps="steps" :class="{ fallback: ready }" />
    <canvas ref="canvas" v-show="ready" width="700" height="310" />
  </div>
</template>

<script setup lang="ts">
import type { Walkthrough } from '#shared/architecture'
import { renderScene } from '~/utils/scene'

const props = defineProps<{ steps: string[]; flow: Walkthrough }>()
const ready = ref(false)
const canvas = ref<HTMLCanvasElement>()
const angles = [-.23, .21, -.12]
let yaw = angles[0]!, goal = yaw, frame = 0, last = 0
let observer: IntersectionObserver
let visible = false
let motion: MediaQueryList

function schedule() {
  if (visible && !frame && !document.hidden) frame = requestAnimationFrame(draw)
}
function draw(time: number) {
  frame = 0
  if (!visible || !canvas.value) return
  const dt = Math.min(50, time - last)
  last = time
  yaw += (goal - yaw) * (1 - Math.exp(-dt / 95))
  if (motion.matches || Math.abs(yaw-goal) < .002) yaw = goal
  renderScene(canvas.value, props.flow, yaw, .48, 1, 1, 1)
  if (yaw !== goal) schedule()
}
function turn(event: PointerEvent) {
  if (event.pointerType !== 'mouse' || motion.matches) return
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  goal = ((event.clientX-rect.left)/rect.width - .5) * .92
  schedule()
}
function rest() {
  goal = angles[props.steps[0] === 'Documents' ? 1 : props.steps[0] === 'React' ? 2 : 0]!
  schedule()
}
onMounted(() => {
  if (!canvas.value?.getContext('2d')) return
  motion = matchMedia('(prefers-reduced-motion: reduce)')
  rest()
  yaw = goal
  observer = new IntersectionObserver(entries => {
    visible = !!entries[0]?.isIntersecting
    if (visible) {
      ready.value = true
      schedule()
    }
  })
  observer.observe(canvas.value.parentElement!)
  document.addEventListener('visibilitychange', schedule)
})
onBeforeUnmount(() => {
  observer?.disconnect()
  document.removeEventListener('visibilitychange', schedule)
  cancelAnimationFrame(frame)
})
</script>

<style scoped>
.cover { position:relative; width:100%; height:100%; background:radial-gradient(ellipse at center,#274641,#121f20 78%); }
.fallback { visibility:hidden; }
canvas { position:absolute; inset:0; width:100%; height:100%; object-fit:contain; }
</style>
