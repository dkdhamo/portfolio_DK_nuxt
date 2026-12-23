<template>
  <section class="architecture" aria-labelledby="flow-title">
    <div class="model">
      <canvas ref="surface" width="700" height="310" aria-hidden="true"
        @pointerdown="start" @pointermove="drag" @pointerup="end" @lostpointercapture="origin = undefined" />
      <div class="controls" role="group" aria-label="3D view">
        <button type="button" aria-label="Rotate diagram left" @click="rotate(-.18)">↶</button>
        <button type="button" aria-label="Reset diagram" @click="reset">Reset</button>
        <button type="button" aria-label="Rotate diagram right" @click="rotate(.18)">↷</button>
      </div>
      <small>Drag to rotate · Select a module</small>
      <div class="trace">
        <div class="readout" aria-live="polite" aria-atomic="true">
          <small>Example · {{ flow.example }} · {{ cursor + 1 }}/{{ flow.trace.length }}</small>
          <div class="event" :key="cursor">{{ flow.trace[cursor]?.event }}</div>
          <div class="playback" aria-hidden="true"><i :style="{ transform: 'scaleX(' + ((cursor + 1) / flow.trace.length) + ')' }" /></div>
        </div>
        <div class="advance">
          <button type="button" aria-label="Previous step" :disabled="cursor === 0" @click="seek(cursor - 1)">←</button>
          <button type="button" class="next" @click="seek((cursor + 1) % flow.trace.length)">
            {{ cursor === flow.trace.length - 1 ? 'Replay ↺' : 'Next step →' }}
          </button>
        </div>
      </div>
    </div>
    <div class="explain">
      <small>Architecture walkthrough</small>
      <h2 id="flow-title">{{ flow.question }}</h2>
      <div class="stages" role="group" aria-label="Explore the architecture">
        <button v-for="(stage,i) in flow.stages" :key="stage.label" type="button"
          :aria-pressed="active === i" @click="select(i)">
          <span>0{{ i + 1 }}</span>{{ stage.label }}
        </button>
      </div>
      <div aria-live="polite" aria-atomic="true">
        <p v-for="(stage,i) in flow.stages" :key="stage.label" :class="{ selected: i === active }">
          <strong>{{ stage.label }}. </strong>{{ stage.detail }}
        </p>
      </div>
      <div class="constraint"><b>Design trade-off</b>{{ flow.consideration }}</div>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { Walkthrough } from '#shared/architecture'
import { renderScene } from '~/utils/scene'

const props = defineProps<{ flow: Walkthrough }>()
const surface = ref<HTMLCanvasElement>()
const active = ref(0)
const cursor = ref(0)
let from = 0
let location = 0
let origin: { x: number; y: number; angle: number; pitch: number; id: number } | undefined
let centers: ReturnType<typeof renderScene> = []
let angle = -.22, pitch = .48, target = angle
let frame = 0, progress = 1, last = 0
let observer: ResizeObserver | undefined
let visible: IntersectionObserver | undefined
let motion: MediaQueryList
let onscreen = false

function queue() {
  if (!frame && onscreen && !document.hidden) frame = requestAnimationFrame(draw)
}
function draw(time: number) {
  frame = 0
  const canvas = surface.value
  if (!canvas || !onscreen || document.hidden) return
  const dt = Math.min(50, time - last)
  last = time
  progress = motion.matches ? 1 : Math.min(1, progress + dt / 620)
  angle = motion.matches || Math.abs(target-angle)<.001 ? target : angle+(target-angle)*(1-Math.exp(-dt/74))
  location = from + (active.value - from) * (progress * progress * (3 - 2 * progress))
  centers = renderScene(canvas, props.flow, angle, pitch, active.value, location, progress)
  if (angle !== target || progress < 1) queue()
}
function select(i: number) {
  seek(props.flow.trace.findIndex(step => step.stage === i))
}
function seek(index: number) {
  const step = props.flow.trace[index]
  if (!step) return
  cursor.value = index
  const i = step.stage
  from = location
  active.value = i
  target = (i-1)*.22
  progress = 0
  queue()
}
function rotate(delta: number) {
  target = Math.max(-.63, Math.min(.63, target + delta))
  queue()
}
function reset() {
  pitch = .48
  select(0)
}
function start(e: PointerEvent) {
  if (!e.isPrimary || e.button !== 0) return
  origin = { x:e.clientX, y:e.clientY, angle, pitch, id:e.pointerId }
  surface.value?.setPointerCapture(e.pointerId)
}
function drag(e: PointerEvent) {
  if (!origin || origin.id !== e.pointerId) return
  target = angle = Math.max(-.63, Math.min(.63, origin.angle + (e.clientX-origin.x)*.006))
  pitch = Math.max(.26, Math.min(.61, origin.pitch+(e.clientY-origin.y)*.004))
  queue()
}
function end(e: PointerEvent) {
  if (!origin || origin.id !== e.pointerId || !surface.value) return
  if (Math.hypot(e.clientX-origin.x,e.clientY-origin.y)<6) {
    const rect = surface.value.getBoundingClientRect()
    const x = (e.clientX-rect.left)*700/rect.width, y = (e.clientY-rect.top)*310/rect.height
    const hit = centers.findIndex(([cx,cy]) => Math.hypot(cx-x,cy-y)<88)
    if (hit >= 0) select(hit)
  }
  origin = undefined
}
onMounted(() => {
  const canvas = surface.value!
  if (!canvas.getContext('2d')) return
  motion = matchMedia('(prefers-reduced-motion: reduce)')
  visible = new IntersectionObserver(entries => {
    onscreen = !!entries[0]?.isIntersecting
    queue()
  })
  visible.observe(canvas)
  observer = new ResizeObserver(() => {
    const w = Math.min(1400, Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2)))
    if (!w) return
    canvas.width = w
    canvas.height = Math.round(w*310/700)
    queue()
  })
  observer.observe(canvas)
  document.addEventListener('visibilitychange', queue)
})
onBeforeUnmount(() => {
  visible?.disconnect()
  observer?.disconnect()
  document.removeEventListener('visibilitychange', queue)
  cancelAnimationFrame(frame)
})
</script>

<style scoped>
.architecture { display:grid; grid-template-columns:minmax(0,1.35fr) minmax(340px,1fr); align-items:center; gap:3%; margin-top:24px; background:linear-gradient(120deg,#152321,#141d1d); border:1px solid #354844; border-radius:18px; overflow:hidden; }
.model { position:relative; background:radial-gradient(ellipse at center,#26403c,transparent 67%); text-align:center; padding:16px 0; }
canvas { width:100%; aspect-ratio:700/310; height:auto; display:block; touch-action:pan-y; cursor:grab; }
canvas:active { cursor:grabbing; }
.controls,.stages { display:flex; gap:6px; justify-content:center; }
button { background:#11201f; color:#f7faf7; border:1px solid #627470; padding:7px; border-radius:8px; min-height:44px; min-width:44px; font-size:.875rem; cursor:pointer; }
.controls button:nth-child(2) { padding-inline:16px; }
button:hover { border-color:var(--brand); }
small { color:var(--brand); font-size:.83rem; font-weight:600; }
.model small { display:block; margin-top:10px; color:#bfceca; font-weight:400; }
.explain { padding:28px 28px 28px 0; }
h2 { font:600 clamp(1.18rem,2vw,1.48rem)/1.32 'DK Archivo',sans-serif; letter-spacing:-.03em; margin:8px 0 18px; }
.stages button { flex:1; font-size:.81rem; }
span { display:block; font:12px/1.5 monospace; }
[aria-pressed=true] { background:var(--brand); border-color:var(--brand); color:#101818; font-weight:600; }
p { font:1rem/1.58 'DK Archivo',sans-serif; color:#d2e1dd; margin:16px 0 0; }
@media(scripting:enabled) {
  p:not(.selected),strong { display:none; }
  .explain div[aria-live] { min-height:7.2em; }
}
@media(scripting:none) { .model,.stages { display:none; } .architecture { display:block; padding-left:20px; } }
@media(max-width:850px) {
  .architecture { grid-template-columns:100%; gap:0; }
  .explain { padding:12px clamp(14px,4vw,30px) 24px; }
  .model { max-width:540px; width:100%; margin:auto; }
  .stages button { padding-inline:3px; }
}
@media(prefers-reduced-motion:no-preference) {
  button { transition:background .2s,border-color .2s,translate .2s; }
  button:hover { translate:0 -2px; }
  .selected { animation:arrive .28s ease-out; }
  @keyframes arrive { from { opacity:.25; translate:0 5px; } }
}
.constraint { border-top:1px solid #39544e; padding-top:14px; font: .96rem/1.55 'DK Archivo',sans-serif; color:#cad8d6; }
.constraint b { display:block; margin-bottom:5px; color:#a2ded2; }
.trace { margin:18px 16px 0; padding:14px; border-radius:12px; border:1px solid #364c48; background:#0d1819; display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; text-align:left; }
.readout { flex:1 1 200px; font-size:.93rem; }
.readout small { color:#9fdad0; margin:0 0 4px; font: .78rem/1.45 monospace; }
.advance { display:flex; gap:6px; }
.advance .next { background:var(--brand); border:0; font-weight:600; color:#101515; padding-inline:12px; }
.advance button:disabled { opacity:.5; cursor:default; }
@media(max-width:850px) { .trace { margin:12px 12px 0; } .explain div[aria-live] { min-height:0; margin-bottom:15px; } }
.playback { margin-top:10px; height:3px; border-radius:4px; background:#314944; overflow:hidden; }
.playback i { display:block; height:100%; background:linear-gradient(90deg,#8edfcc,#ff995b); transform-origin:left; }
@media (prefers-reduced-motion:no-preference) {
  .playback i { transition:transform .42s var(--motion); }
  .stages button[aria-pressed=true] span { display:inline-block; animation:stage-pick .32s var(--motion); }
  @keyframes stage-pick { from { scale:.75; translate:0 3px; } }
}
</style>
