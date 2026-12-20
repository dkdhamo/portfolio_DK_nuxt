<template>
  <div class="stack" :class="{ modelLive: ready }">
    <svg v-show="!ready" viewBox="0 0 300 280" aria-hidden="true">
      <defs>
        <linearGradient id="bronze">
          <stop stop-color="#733d25" />
          <stop offset=".32" stop-color="#ffd6a0" />
          <stop offset=".72" stop-color="#a85725" />
          <stop offset="1" stop-color="#ffc294" />
        </linearGradient>
      </defs>
      <g v-for="i in [2, 1, 0]" :key="i" :transform="'translate(150 ' + (71 + i * 60) + ') scale(1 .46)'">
        <circle cy="30" r="102" fill="#0d1618" stroke="url(#bronze)" stroke-width="8" />
        <circle r="104" fill="#233639" stroke="#839c99" stroke-width="4" />
        <circle
          r="86"
          fill="none"
          :stroke="stage === i ? '#ff9949' : '#91aaa9'"
          stroke-width="18"
          stroke-dasharray="5 6"
        />
        <circle v-if="i === 1 && stage > 0 && slotIndex >= 0" :transform="'rotate(' + slotIndex * 90 + ')'" cx="86" r="14" fill="#fff2be" />
        <circle r="61" fill="#101b1d" stroke="url(#bronze)" stroke-width="10" />
        <path
          v-for="k in 12"
          :key="k"
          :transform="'rotate(' + k * 30 + ')'"
          d="M0 -57 L24 -15 L6 -24Z"
          fill="#56716d"
        />
        <circle r="19" :fill="stage === i ? '#ff9949' : '#75bdb0'" />
      </g>
    </svg>
    <canvas
      @webglcontextlost.prevent="lost"
      @webglcontextrestored="restore"
      ref="surface"
      :style="{ opacity: ready ? 1 : 0, pointerEvents: ready ? 'auto' : 'none' }"
      aria-hidden="true"
      @pointerdown="start"
      @pointermove="turn"
      @lostpointercapture="end"
      @pointerleave="turnBy(0)"
    />
    <span class="readout" :style="{ '--level': stage }" aria-hidden="true">{{
      slotIndex < 0 && stage > 0 ? 'No source' : ['Encode', 'Match', 'Quote'][stage]
    }}</span>
  </div>
  <div class="tools" :class="{ available: ready }" v-if="!failed" role="group" aria-label="Model controls">
    <button
      type="button"
      aria-label="Rotate left"
      @click="turnBy(-0.55)"
    >
      ↶
    </button>
    <button type="button" class="explode" @click="expanded = !expanded">
      {{ expanded ? 'Assemble' : 'Expand' }}
    </button>
    <button
      type="button"
      aria-label="Rotate right"
      @click="turnBy(0.55)"
    >
      ↷
    </button>
    <button type="button" @click="reset">Reset</button>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{ stage: number; slotIndex: number }>()
const surface = ref<HTMLCanvasElement>()
const ready = ref(false)
const failed = ref(false)
const expanded = ref(false)
let device: ReturnType<typeof import('~/utils/instrument').instrument>
let observer: IntersectionObserver
let size: ResizeObserver
let motion: MediaQueryList
let visible = false
let frame = 0
let last = 0
let yaw = 0
let hover = 0
let pitch = 0
let pulse = 0
let drag: { id: number; x: number; y: number; start: number; tilt: number } | undefined

// Critically damped camera, integrated analytically for uneven frame intervals.
function axis(value: number) {
  let speed = 0
  return (goal: number, dt: number, direct: boolean) => {
    const offset = value - goal
    const k = 15
    const decay = Math.exp(-dt * k)
    const delta = (speed + k * offset) * dt
    value = goal + (offset + delta) * decay
    speed = (speed - k * delta) * decay
    if (direct || (Math.abs(value - goal) < 0.001 && Math.abs(speed) < 0.01)) {
      value = goal
      speed = 0
    }
    return value
  }
}
const spin = axis(-0.84),
  elevation = axis(1.23),
  distance = axis(0.67),
  focus = axis(0)

function request() {
  if (!visible || document.hidden || !device || frame) return
  frame = requestAnimationFrame(tick)
}
let slowFrames = 0
function tick(now: number) {
  frame = 0
  if (!visible || document.hidden || !device) return
  if (device.low && now - last < 32) {
    request()
    return
  }
  // Ignore pauses between separate interactions. Lower pixel density only
  // after sustained missed frames on a high density display.
  const interval = now - last
  slowFrames = interval > 36 && interval < 160 ? slowFrames + 1 : 0
  if (slowFrames === 6) device.conserve()
  const dt = last ? Math.min(0.065, (now - last) / 1000) : 0
  last = now
  const still = motion.matches
  const slot = Math.max(0, props.slotIndex)
  const targetYaw = yaw + (still ? -1.37 : -props.stage * 1.37 + hover - slot * Math.PI / 2)
  const targetPitch = still ? 0.95 : Math.max(0.48, Math.min(1.38, 0.95 + pitch + props.stage * 0.09))
  const gap = expanded.value ? 0.61 : 0.37
  const a = spin(targetYaw, dt, still)
  const t = elevation(targetPitch, dt, still)
  const z = distance(gap, dt, still)
  const s = focus(props.stage, dt, still)
  pulse = still ? 1 : Math.min(1, pulse + dt * 1.22)
  device.draw(a, t, z, s, pulse, props.slotIndex)
  ready.value = true
  if (a !== targetYaw || t !== targetPitch || z !== gap || s !== props.stage || pulse < 1) request()
}
function start(e: PointerEvent) {
  if (!e.isPrimary || e.button !== 0 || !ready.value) return
  surface.value?.setPointerCapture(e.pointerId)
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, start: yaw, tilt: pitch }
  hover = 0
}
function turn(e: PointerEvent) {
  if (!e.isPrimary) return
  if (drag) {
    yaw = drag.start + (e.clientX - drag.x) * 0.016
    pitch = Math.max(-0.46, Math.min(0.34, drag.tilt + (e.clientY - drag.y) * 0.005))
  } else if (e.pointerType === 'mouse' && !motion.matches) {
    hover = (e.offsetX / surface.value!.clientWidth - 0.5) * 0.47
  } else return
  request()
}
function end(e: PointerEvent) {
  if (!drag || drag.id !== e.pointerId) return
  drag = undefined
  hover = 0
  request()
}
function turnBy(amount: number) {
  hover = 0
  yaw += amount
  request()
}
function reset() {
  yaw = hover = pitch = 0
  expanded.value = false
  request()
}
function pause() {
  cancelAnimationFrame(frame)
  frame = 0
}
let loading = false
async function activate() {
  if (!visible || document.hidden || loading || failed.value) return
  if (!device) {
    loading = true
    try {
      const { instrument } = await import('~/utils/instrument')
      if (!surface.value || !visible || document.hidden || failed.value) return
      device = instrument(surface.value)
      failed.value = !device
    } catch {
      failed.value = true
    } finally {
      loading = false
    }
  }
  request()
}
function lost() {
  pause()
  ready.value = false
  failed.value = true
  device = undefined
}
function restore() {
  failed.value = false
  activate()
}
function visibility() {
  if (!visible || document.hidden) {
    pause()
    return
  }
  activate()
}
watch(
  [() => props.stage, () => props.slotIndex],
  () => {
    pulse = 0
    if (!motion.matches && props.stage === 1) {
      yaw = hover = pitch = 0
    }
    request()
  },
)
watch(expanded, request)
onMounted(() => {
  motion = matchMedia('(prefers-reduced-motion: reduce)')
  motion.addEventListener('change', request)
  size = new ResizeObserver(() => {
    device?.resize()
    request()
  })
  size.observe(surface.value!)
  document.addEventListener('visibilitychange', visibility)
  observer = new IntersectionObserver(([entry]) => {
    visible = !!entry?.isIntersecting
    visibility()
  })
  observer.observe(surface.value!)
})
onBeforeUnmount(() => {
  visible = false
  pause()
  observer?.disconnect()
  size?.disconnect()
  motion?.removeEventListener('change', request)
  document.removeEventListener('visibilitychange', visibility)
  device?.dispose()
  device = undefined
})
</script>

<style scoped>
.stack {
  height: clamp(246px, 35vw, 322px);
  position: relative;
  background:
    radial-gradient(ellipse 33% 8% at 50% 89%, #050b0b, transparent),
    radial-gradient(ellipse, #293c39, transparent 68%);
}
canvas,
svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
canvas {
  touch-action: pan-y pinch-zoom;
  cursor: grab;
}
canvas:active {
  cursor: grabbing;
}
@media (scripting: none) {
  .tools {
    display: none;
  }
}
.readout {
  pointer-events: none;
  position: absolute;
  left: 0;
  top: 3px;
  color: #ffb97e;
  font: 12px monospace;
  text-transform: uppercase;
}
.stack::after {
  content: 'Drag to turn';
  display: none;
  position: absolute;
  right: 0;
  top: 3px;
  color: #c1cfca;
  font: 12px system-ui;
  pointer-events: none;
}
.modelLive::after {
  display: block;
}
@media (min-width: 1100px) {
  .readout {
    top: calc(27% + 22% * var(--level));
  }
  .readout::after {
    content: '';
    display: inline-block;
    vertical-align: middle;
    margin-left: 6px;
    width: 14px;
    border-top: 1px solid currentColor;
  }
}
.tools {
  visibility: hidden;
  display: flex;
  justify-content: center;
  gap: 4px;
  margin-bottom: 8px;
}
.available {
  visibility: visible;
}
.tools button {
  font: 14px system-ui;
  color: var(--paper);
  background: #14201f;
  border: 1px solid #657871;
  border-radius: 5px;
  min-width: 44px;
  min-height: 44px;
  padding: 0 7px;
}
.tools button[aria-label] {
  font-size: 24px;
}
.tools button:hover,
.tools button:focus-visible {
  color: var(--brand);
}
.explode {
  width: 88px;
}
@media (prefers-reduced-motion: no-preference) {
  .readout {
    transition:
      color 0.2s ease,
      top 0.42s var(--motion);
  }
  .stack:hover .readout {
    color: #ffe1bc;
  }
  .available button:hover {
    border-color: var(--brand);
  }
}
</style>
