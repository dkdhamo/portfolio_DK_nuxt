<template>
  <section class="impact" aria-labelledby="impact-title">
    <h2 id="impact-title">Engineering Impact</h2>
    <div class="outcomes">
      <details v-for="(item, i) in outcomes" :key="item.title">
        <summary>
          <span class="number" aria-hidden="true">0{{ i + 1 }}</span>
          <span class="result">{{ item.title }} <span class="indicator" aria-hidden="true">+</span></span>
        </summary>
        <p>{{ item.detail }}</p>
      </details>
    </div>
  </section>
</template>

<script setup lang="ts">
const outcomes = [
  {
    title: 'Made event workers easier to recover',
    detail: 'I led a migration that gave background workers more control over how they pause, resume and recover from interruptions.',
  },
  {
    title: 'Brought test results and logs into one AI tool',
    detail: 'I built a read-only assistant that brings together test results, logs and metrics to help explain performance regressions.',
  },
  {
    title: 'Removed a limit on bulk searches',
    detail: 'I fixed an Elasticsearch query limit so people could search large groups of values in one production request.',
  },
]
</script>

<style scoped>
.impact {
  padding-block: clamp(28px, 4vw, 48px);
  border-block: 1px solid var(--rule);
}
h2 { font: 600 clamp(1.55rem, 3vw, 2.125rem)/1.22 Poppins, sans-serif; letter-spacing: -.045em; margin: 0 0 24px; }
.outcomes { display: grid; grid-template-columns: repeat(3, 1fr); }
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
  margin-bottom: 18px;
  color: #b3b1ae;
  font-size: 14px;
  font-variant-numeric: tabular-nums;
}
.number::after { content: ''; width: 44px; height: 2px; background: var(--brand); }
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
@media (prefers-reduced-motion: no-preference) {
  .number::after { transform-origin: left; transition: transform .24s ease; }
  details[open] .number::after { transform: scaleX(1.8); }
}
</style>
