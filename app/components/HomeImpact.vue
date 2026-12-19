<template>
  <section class="impact" aria-labelledby="impact-title">
    <h2 id="impact-title">Engineering Impact</h2>
    <div class="outcomes">
      <details v-for="(item, i) in outcomes" :key="item.title">
        <summary>
          <span class="number" aria-hidden="true">0{{ i + 1 }} / {{ item.area }}
            <svg width="56" height="20" viewBox="0 0 56 20" fill="none" stroke-width="2">
              <path :d="item.trace" stroke="#699a96" />
              <path class="signal" :d="item.trace" pathLength="1" stroke="var(--brand)" />
            </svg>
          </span>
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
    area: 'Event processing',
    trace: 'M1 11h10l4-8 6 14 4-6h8l4-8 6 14 4-6h8',
    title: 'Improved recovery for event workers',
    detail: 'I led a migration that gave background workers more control over how they pause, resume and recover from interruptions.',
  },
  {
    area: 'Diagnostics',
    trace: 'M1 3h13l9 7h32M1 17h13l9-7M1 10h22',
    title: 'Connected logs and tests in one AI tool',
    detail: 'I built a read-only assistant that brings together test results, logs and metrics to help explain performance regressions.',
  },
  {
    area: 'Search',
    trace: 'M1 4h22m4 0h12M1 10h32m4 0h10M1 16h16m4 0h34',
    title: 'Enabled larger Elasticsearch queries',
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
.signal { stroke-dasharray: 1; stroke-dashoffset: .65; }
details[open] .signal, summary:is(:hover, :focus-visible) .signal { stroke-dashoffset: 0; }
@media (prefers-reduced-motion: no-preference) {
  .signal { transition: stroke-dashoffset .46s ease; }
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
@media (prefers-reduced-motion: no-preference) {
  .number::after { transform-origin: left; transition: transform .24s ease; }
  details[open] .number::after { transform: scaleX(1.8); }
}
</style>
