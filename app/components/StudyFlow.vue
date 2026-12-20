<template>
  <ol class="flow" @pointermove="orbit" @pointerleave="clearOrbit" :data-source="steps[0]" aria-label="Simplified workflow">
    <li v-for="step in steps" :key="step">
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
        <path :d="icons[step]" />
      </svg>
      {{ step }}
    </li>
  </ol>
</template>

<script setup lang="ts">
defineProps<{ steps: string[] }>()
function orbit(e: PointerEvent) {
  if (e.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const el = e.currentTarget as HTMLElement
  const bounds = el.getBoundingClientRect()
  el.style.setProperty('--turn', ((e.clientX - bounds.left) / bounds.width - .5) * 30 + 'deg')
  el.style.setProperty('--lift', (.5 - (e.clientY - bounds.top) / bounds.height) * 26 + 'deg')
}
function clearOrbit(e: PointerEvent) {
  const el = e.currentTarget as HTMLElement
  el.style.removeProperty('--turn')
  el.style.removeProperty('--lift')
}
const icons: Record<string, string> = {
  Assistant: 'M3 4h18v13H9l-5 4v-4H3z M8 10h.1m4 0h.1m4 0h.1',
  'MCP server': 'M3 4h18v6H3z M3 14h18v6H3z M7 7h1m-1 10h1',
  'DevOps API': 'M8 6l-6 6 6 6m8-12 6 6-6 6m-3-15-2 18',
  Documents: 'M6 2h9l4 4v16H6z M14 2v6h5M9 12h7m-7 4h5',
  Retrieval: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
  Answer: 'M4 3h16v14H9l-5 4z M8 10l3 3 5-6',
  React: 'M2 4h20v16H2z M2 9h20M6 6.5h.2',
  'Spring Boot': 'M12 2l10 5-10 5L2 7z M2 12l10 5 10-5M2 17l10 5 10-5',
  SQL: 'M3 6a9 4 0 1 0 18 0 9 4 0 1 0-18 0v12a9 4 0 0 0 18 0V6 M3 12a9 4 0 0 0 18 0',
}
</script>

<style scoped>
.flow {
  display: flex;
  list-style: none;
  padding: 0 3%;
  margin: 0;
  align-items: center;
  justify-content: center;
  min-height: 144px;
  height: 100%;
  background: radial-gradient(#ffffff13 1px, transparent 1px) center/16px 16px, #151515;
  container-type: inline-size;
}
li { width: 33.333%; text-align: center; color: var(--paper); font-size: clamp(.73rem, 3.1cqw, .98rem); position: relative; }
svg { display: block; margin: 0 auto 12px; padding: 13px; width: 56px; height: 56px; color: var(--brand); background: #241b15; border: 1px solid #8a512d; border-radius: 16px; }
li + li::before { content: ''; position: absolute; top: 28px; left: calc(-50% + 31px); width: calc(100% - 62px); height: 1px; background: var(--brand); }
li + li::after { content: ''; position: absolute; top: 25px; right: calc(50% + 31px); width: 7px; height: 7px; border: solid var(--brand); border-width: 1px 1px 0 0; transform: rotate(45deg); }
.flow[data-source="Documents"] li:nth-child(2) svg {
  border-radius: 50%;
  outline: 2px dotted #aabeb7;
  outline-offset: 3px;
  color: var(--brand);
  box-shadow: inset 0 0 0 4px #172421, inset 0 0 0 5px #a46338;
}
.flow[data-source="Documents"] svg {
  border-radius: 5px;
  background: #172b29;
  border-color: #669088;
  color: #c7ede1;
  box-shadow: -3px 3px #38544f, -6px 6px #243b38;
}
.flow[data-source="Assistant"] li:nth-child(2) svg { background: var(--brand); color: #151515; }
.flow[data-source="React"] svg { border-radius: 3px; border-top-width: 6px; background: #27272d; }
.flow[data-source="React"] li::before { background: transparent; border-top: 1px dashed var(--brand); }
@media (prefers-reduced-motion: no-preference) {
  .flow { perspective: 550px; }
  .flow li { transform-style: preserve-3d; transform: rotateX(var(--lift,0deg)) rotateY(var(--turn,0deg)); transition: transform .22s ease-out; }
  .flow li svg { translate: 0 0 18px; }
  .flow:hover li + li::before { animation: transmit .58s var(--motion); }
  .flow:hover li:last-child::before { animation-delay: .12s; }
  @keyframes transmit { from { clip-path: inset(0 95% 0 0); } to { clip-path: inset(0); } }
}
</style>
