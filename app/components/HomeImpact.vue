<template>
  <section class="impact" aria-labelledby="impact-title">
    <h2 id="impact-title">{{ copy.impact }}</h2>
    <div class="outcomes">
      <details v-for="(item, i) in outcomes" :key="i">
        <summary>
          <span class="number" aria-hidden="true">0{{ i + 1 }} / {{ item.area }}
            <span class="model" :class="['diagram-' + (i % 3)]">
              <span class="assembly">
                <i v-for="part in 3" :key="part" :style="{ '--n': part - 2 }"><b /></i>
              </span>
            </span>
          </span>
          <span class="result">{{ item.title }} <span class="indicator" aria-hidden="true">+</span></span>
        </summary>
        <p>{{ item.detail }}</p>
      </details>
    </div>
  </section>
</template>

<script setup lang="ts">
const { copy } = useSiteLayout()
import type { Homepage } from '#shared/home'
defineProps<{ outcomes: Homepage['impact'] }>()
</script>

<style scoped>
.impact {
  overflow-wrap: anywhere;
  padding-block: clamp(28px, 4vw, 48px);
  border-block: 1px solid var(--rule);
}
h2 { font: 600 clamp(1.55rem, 3vw, 2.125rem)/1.22 Poppins, sans-serif; letter-spacing: -.045em; margin: 0 0 24px; }
.outcomes { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 285px), 1fr)); }
details { padding-inline: min(2vw, 28px); border-left: 1px solid var(--rule); }
details:first-child { padding-left: 0; border: none; }
details:last-child { padding-right: 0; }
summary {
  display: block;
  cursor: pointer;
  list-style: none;
  font-size: 1.2rem;
  font-weight: 600;
  line-height: 1.32;
  letter-spacing: -.028em;
  text-wrap: balance;
}
summary::-webkit-details-marker { display: none; }
.number {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 8px;
  color: #b3b1ae;
  font-size: 14px;
  font-variant-numeric: tabular-nums;
}
.model { position: relative; margin-left: auto; margin-right: 8px; flex: 0 0 72px; height: 62px; perspective: 260px; }
.assembly, .model i, .model b { position: absolute; transform-style: preserve-3d; }
.assembly { inset: 0; transform: rotateX(56deg) rotateZ(-32deg); }
.model i {
  width: 34px; height: 34px; top: 14px; left: 19px; transform: translateZ(calc(var(--n) * 12px));
  background: linear-gradient(120deg,#466965,#142a29); border: 1px solid #95cec3; color: #91caba;
  box-shadow: 0 1px #537e75,0 2px #40645c,0 4px #1a3834,0 5px #0e1514;
}
.model i:nth-child(2) { color: #ffcc89; border-color: #ffae6e; background: linear-gradient(140deg,#ffc28f,#ce5f28); box-shadow: 0 2px #b3511c,0 4px #743518; }
.model b { inset: 6px; border: 1px solid currentColor; }
.diagram-0 i { width: 20px; height: 26px; top: 18px; left: 26px; transform: translateX(calc(var(--n) * 24px)) rotateY(-24deg); }
.diagram-0 b { inset: 5px 3px; border-width: 2px 0; }
.diagram-1 i { transform: translateZ(calc(var(--n) * 10px)) translateX(calc(var(--n) * 7px)); }
.diagram-1 b { border-width: 0 0 2px 2px; }
.diagram-2 i, .diagram-2 b { border-radius: 50%; }
@media(prefers-reduced-motion:no-preference) {
  .assembly, .model i { transition: transform .52s cubic-bezier(.18,.7,.24,1); }
  details[open] .assembly, summary:is(:hover,:focus-visible) .assembly { transform: rotateX(42deg) rotateZ(-8deg); }
  details[open] .model:not(.diagram-0) i { transform: translateZ(calc(var(--n) * 18px)); }
  details[open] .diagram-0 i { transform: translateX(calc(var(--n) * 26px)) rotateY(12deg); }
}
.result { display: flex; justify-content: space-between; gap: 10px; }
.indicator { align-self: start; color: var(--brand); display: inline-block; transition: transform .18s ease; }
details[open] .indicator { transform: rotate(45deg); }
summary:hover .number, summary:focus-visible .number { color: var(--brand); }
p { margin: 16px 0 0; color: #d4d3d0; font: 400 1rem/1.65 'Open Sans', sans-serif; }
@media (max-width: 760px) {
  .outcomes { grid-template-columns: 1fr; }
  details { padding: 22px 0; border: none; border-top: 1px solid var(--rule); }
  details:first-child { padding-top: 0; }
  details:last-child { padding-bottom: 0; }
  .number { margin-bottom: 10px; }
}
@media(prefers-reduced-motion:no-preference) {
  details[open] p { animation:reveal-detail .32s var(--motion); }
  @keyframes reveal-detail { from { opacity:.2; transform:translateY(-5px); } }
  @supports(animation-timeline:view()) {
    .model { animation:align-model linear both; animation-timeline:view(); animation-range:entry 0% entry 100%; }
    @keyframes align-model { from { rotate:-16deg; translate:0 8px; } to { rotate:0deg; translate:0; } }
  }
}
</style>
