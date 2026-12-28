<template>
  <section class="architecture" aria-labelledby="flow-title">
    <div class="inner">
      <h2 id="flow-title">{{ flow.question }}</h2>
      <div class="model" aria-hidden="true">
        <canvas ref="surface" :class="{ ready }" v-on="events" @click.capture="click" />
        <div v-show="ready" ref="tags" class="tags" />
        <div v-if="!ready" class="stills"><img v-for="(stage, i) in flow.stages" :key="i" :class="{ on: active === i }" :src="'/img/stills/part-' + stage.model + '.webp'" alt="" width="320" height="300" loading="lazy" decoding="async" /></div>
        <p v-if="ready" class="tip"><TouchText text="Pick a part to jump to it, or drag to turn" /></p>
      </div>
      <div class="explain">
        <div class="trace">
          <div class="readout" aria-live="polite" aria-atomic="true">
            <small>{{ flow.example }}: step {{ cursor + 1 }} of {{ flow.trace.length }}</small>
            <div class="event">{{ flow.trace[cursor]?.event }}</div>
          </div>
          <div class="playback" aria-hidden="true"><i :style="{ transform: 'scaleX(' + ((cursor + 1) / flow.trace.length) + ')' }" /></div>
          <div class="advance">
            <button type="button" class="next" @click="seek((cursor + 1) % flow.trace.length)">{{ cursor === flow.trace.length - 1 ? 'Start again' : 'Next step' }}</button>
            <button type="button" :disabled="cursor === 0" @click="seek(cursor - 1)">Back<span class="sr-only"> one step</span></button>
          </div>
        </div>
        <div class="stages" role="group" aria-label="Parts of the system">
          <button v-for="(stage, i) in flow.stages" :key="stage.label" type="button" :aria-pressed="active === i" @click="select(i); reveal(details)">{{ stage.label }}</button>
        </div>
        <div ref="details" class="details">
          <p v-for="(stage, i) in flow.stages" :key="stage.label" :class="{ selected: i === active }"><strong>{{ stage.label }}. </strong>{{ stage.detail }}</p>
        </div>
        <p class="constraint"><b>Trade-off</b> {{ flow.consideration }}</p>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { Walkthrough } from '#shared/architecture'
import type { ProjectModel } from '#shared/projectMeta'

const props = defineProps<{ flow: Walkthrough; model: ProjectModel }>()
const surface = ref<HTMLCanvasElement>()
const tags = ref<HTMLElement>()
const details = ref<HTMLElement>()
const active = ref(0)
const cursor = ref(0)
const walk = { active: 0, from: 0, progress: 1 }
const { ready, events, click, wake } = useView({
  canvas: surface, tags, pick: select, make: scenes => scenes.walkScenery(props.flow.stages, modelTones[props.model], walk),
})

function select(stage: number) { seek(props.flow.trace.findIndex(step => step.stage === stage)) }
function seek(index: number) {
  const step = props.flow.trace[index]
  if (!step) return
  cursor.value = index
  if (step.stage !== active.value) {
    const t = walk.progress
    walk.from += (walk.active - walk.from) * t * t * (3 - 2 * t)
    walk.active = active.value = step.stage
    walk.progress = 0
  }
  wake()
}
</script>

<style scoped>
.architecture { background: linear-gradient(#00000052 0 0) var(--sky); padding: clamp(40px, 6vw, 84px) var(--gutter); }
.inner { max-width: 1280px; margin: auto; display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(340px, 1fr); gap: 10px clamp(28px, 4vw, 64px); align-items: center; }
h2 { grid-column: 1 / -1; font-size: min(clamp(1.6rem, 2.7vw, 2.4rem), 10vw); font-weight: 680; font-stretch: 118%; line-height: 1.12; letter-spacing: -.02em; margin: 0; max-width: 24ch; text-wrap: balance; }
.model { position: relative; aspect-ratio: 8 / 5.4; }
canvas { position: absolute; inset: 0; width: 100%; height: 100%; touch-action: pan-y; visibility: hidden; }
canvas.ready { visibility: visible; }
.tags { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
.tags :deep(span) { position: absolute; left: 0; top: 0; white-space: nowrap; padding: 4px 10px; border-radius: 5px; background: rgb(var(--shade-rgb) / .85); color: var(--paper); font-size: .8125rem; font-weight: 550; }
.stills { position: absolute; inset: 0; display: grid; grid-template-columns: repeat(3, 1fr); align-items: center; }
.stills img { width: 100%; height: auto; opacity: .62; }
.stills .on { opacity: 1; }
.tip { position: absolute; bottom: 0; left: 50%; translate: -50%; width: max-content; max-width: 96%; margin: 0; padding: 5px 12px; border-radius: 5px; background: rgb(var(--shade-rgb) / .85); color: var(--paper); font-size: .875rem; line-height: 1.4; text-align: center; pointer-events: none; }
.trace { padding: 20px; border-radius: 12px; background: var(--paper); color: #14201e; }
.readout { min-height: 5.4em; }
.readout small { font-size: .875rem; color: #4c5753; }
.event { font-size: 1.1875rem; font-weight: 650; line-height: 1.35; margin-top: 4px; }
.playback { height: 6px; border-radius: 3px; background: #d9d6cc; overflow: hidden; margin: 6px 0 16px; }
.playback i { display: block; height: 100%; background: var(--brand-deep); transform-origin: left; }
button { min-height: 46px; padding: 0 16px; border-radius: 7px; font: inherit; font-weight: 600; font-size: 1rem; cursor: pointer; }
.advance { display: flex; flex-wrap: wrap; gap: 8px; }
.advance button { border: 1.5px solid #14201e; background: none; color: #14201e; }
.advance button:enabled:hover { background: #14201e14; }
.advance .next { background: var(--brand); border-color: var(--brand-line); color: #1a0f07; }
.advance .next:enabled:hover { background: var(--brand-light); }
.advance button:disabled { opacity: .45; cursor: default; }
.stages { display: flex; gap: 4px; padding: 4px; border-radius: 10px; background: #ffffff1c; margin: 18px 0 0; }
/* Each name gets the room it needs, so long ones stay whole on narrow phones. */
.stages button { flex: 1 1 auto; padding: 0 4px; border: 0; background: none; color: var(--paper); font-size: min(.9375rem, 4.4vw); }
.stages button:not([aria-pressed=true]):hover { background: #ffffff1a; }
.stages [aria-pressed=true] { background: var(--paper); color: #14201e; }
p { font-size: 1.0625rem; line-height: 1.58; color: #e9e6dc; margin: 16px 0 0; }
.details { scroll-margin-block: 24px 12px; }
.constraint { border-top: 1px solid #ffffff38; padding-top: 16px; font-size: 1rem; }
.constraint b { color: var(--paper); }
@media (scripting: enabled) { .details p:not(.selected), .details strong { display: none; } .details { min-height: 7em; } }
@media (scripting: none) { .advance, .stages, .trace { display: none; } }
@media (max-width: 899px) {
  .inner { grid-template-columns: minmax(0, 1fr); }
  .model { margin-inline: calc(-.6 * var(--gutter)); }
  .details { min-height: 0; }
}
/* On a phone held sideways the model stays in view beside its steps. */
@media (min-width: 600px) and (max-width: 899px) and (max-height: 520px) {
  .inner { grid-template-columns: minmax(0, 1.1fr) minmax(280px, 1fr); gap: 16px 28px; align-items: start; }
  .model { position: sticky; top: 16px; margin: 0; }
  .stages button { font-size: .875rem; }
}
@media (prefers-reduced-motion: no-preference) { .playback i { transition: transform .42s var(--motion); } .advance button { transition: background-color .15s; } }
</style>
