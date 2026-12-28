<template>
  <div>
    <div class="an-header">
      <h1 class="admin-title" style="margin-bottom:0;">Analytics</h1>
      <div class="an-range" role="group" aria-label="Time to show">
        <button
          v-for="opt in ranges"
          :key="opt"
          type="button"
          class="an-range__btn"
          :aria-pressed="days === opt"
          @click="days = opt"
        >
          {{ opt }} days
        </button>
      </div>
    </div>

    <div v-if="error" class="admin-alert-error" role="alert">
      <p>The statistics could not be loaded, so there are no numbers here. Check that you are signed in.</p>
      <button type="button" class="admin-btn admin-btn-secondary" :disabled="loading" @click="refresh()">Try again</button>
    </div>
    <div v-else class="an-body" :aria-busy="loading">
    <!-- Summary -->
    <div class="row">
      <div class="col-6 col-xl-3">
        <div class="an-tile">
          <div class="an-tile__label">Daily visitors</div>
          <div class="an-tile__value">{{ fmt(totals.visitors) }}</div>
          <div class="an-tile__note">Someone who comes on two days counts twice</div>
        </div>
      </div>
      <div class="col-6 col-xl-3">
        <div class="an-tile">
          <div class="an-tile__label">Page views</div>
          <div class="an-tile__value">{{ fmt(totals.views) }}</div>
          <div class="an-tile__note">Every opened page</div>
        </div>
      </div>
      <div class="col-6 col-xl-3">
        <div class="an-tile">
          <div class="an-tile__label">Clicks</div>
          <div class="an-tile__value">{{ fmt(totals.clicks) }}</div>
          <div class="an-tile__note">Resume, contact, case studies, other sites</div>
        </div>
      </div>
      <div class="col-6 col-xl-3">
        <div class="an-tile">
          <div class="an-tile__label">Average load time</div>
          <div class="an-tile__value">{{ totals.avgLoadMs ? (totals.avgLoadMs / 1000).toFixed(2) + ' s' : '—' }}</div>
          <div class="an-tile__note">On the visitors’ own devices</div>
        </div>
      </div>
    </div>

    <!-- Daily chart -->
    <div class="admin-card">
      <h2 class="admin-section-title" style="margin-top:0;">
        Per day
        <span class="admin-hint">bars are page views, lines are visitors, days in Indian time</span>
      </h2>

      <div v-if="!maxViews" class="an-empty">No visits in this time.</div>

      <div v-else class="an-chart-wrap">
        <svg
          class="an-chart"
          :viewBox="`0 0 ${chartW} ${chartH}`"
          role="img"
          :aria-label="`Page views per day for the last ${series.length} days. The highest day is ${busiest?.day} with ${busiest?.views} views.`"
          preserveAspectRatio="none"
        >
          <line
            v-for="t in yTicks"
            :key="t.v"
            :x1="0" :x2="chartW" :y1="t.y" :y2="t.y"
            class="an-chart__grid"
          />
          <g v-for="(d, i) in series" :key="d.day">
            <rect
              class="an-chart__bar"
              :x="i * barStep + barGap / 2"
              :y="chartH - barH(d.views)"
              :width="barW"
              :height="barH(d.views)"
            >
              <title>{{ d.day }} — {{ d.views }} views, {{ d.visitors }} visitors</title>
            </rect>
            <rect
              v-if="d.visitors"
              class="an-chart__visitors"
              :x="i * barStep + barGap / 2"
              :y="chartH - barH(d.visitors) - 1"
              :width="barW"
              height="2"
            />
          </g>
        </svg>
        <div class="an-chart__axis">
          <span>{{ series[0]?.day }}</span>
          <span>{{ fmtNum(maxViews) }} max</span>
          <span>{{ series[series.length - 1]?.day }}</span>
        </div>
      </div>
    </div>

    <!-- Breakdowns -->
    <div class="row">
      <div v-for="panel in panels" :key="panel.title" class="col-12 col-lg-6">
        <div class="admin-card">
          <h2 class="admin-section-title" style="margin-top:0;">{{ panel.title }}</h2>
          <div v-if="!panel.rows.length" class="an-empty">Nothing yet.</div>
          <ul v-else class="an-bars list-unstyled">
            <li v-for="row in panel.rows" :key="row.label" class="an-bar">
              <div class="an-bar__fill" :style="{ width: pct(row.count, panel.rows) + '%' }"></div>
              <span class="an-bar__label">{{ panel.format ? panel.format(row.label) : (row.label || '—') }}</span>
              <span class="an-bar__count">{{ fmt(row.count) }}</span>
            </li>
          </ul>
          <p v-if="panel.tags" class="an-note">Do you want to see how often one of your own links is used? End it with a name, for example <code class="an-tag">?utm_source=resume</code> in your resume. Its visits are then listed as “resume”.</p>
        </div>
      </div>
    </div>

    <!-- Raw event log -->
    <div class="admin-card">
      <h2 class="admin-section-title" style="margin-top:0;">
        Recent activity
        <span class="admin-hint">newest first</span>
      </h2>
      <div v-if="!recent.length" class="an-empty">Nothing yet.</div>
      <div v-else class="admin-table-wrap">
        <table class="admin-table">
          <thead><tr><th>When</th><th>What</th><th>From</th><th>Device</th></tr></thead>
          <tbody>
            <tr v-for="e in showAll ? recent : recent.slice(0, 20)" :key="e.id">
              <td>{{ atHome(e.createdAt) }}</td>
              <td v-if="e.eventType === 'click'"><span class="an-pill an-pill--click">Clicked</span> {{ describeClick(e.target) }}<small>on {{ e.path }}</small></td>
              <td v-else><span class="an-pill">Opened</span> {{ e.path }}</td>
              <td>{{ [e.city, e.country && countryName(e.country)].filter(Boolean).join(', ') || 'Unknown place' }}<small v-if="e.source">{{ e.source === 'direct' ? 'typed in or from an app' : 'through ' + e.source }}</small></td>
              <td>{{ [e.browser, e.browserVersion, e.os && 'on ' + e.os].filter(Boolean).join(' ') || 'Unknown device' }}<small>{{ details(e) }}</small></td>
            </tr>
          </tbody>
        </table>
        <button v-if="recent.length > 20" type="button" class="admin-btn admin-btn-secondary an-more" :aria-expanded="showAll" @click="showAll = !showAll">{{ showAll ? 'Show only the latest 20' : `Show all ${recent.length}` }}</button>
      </div>
    </div>

    <p class="an-note open-sans-font">
      Cookie-free and no permission prompts: no cookie is set, no IP address is stored, and
      visitors are counted with a salted hash that changes every day, so the same person is
      not traceable across days. Location is city-level from the CDN, never GPS. Bots are
      filtered out, <code>/admin</code> is never recorded, and your own visits do not count
      while you are signed in here.
    </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { atHome } from '#shared/time'
import { describeClick } from '#shared/activity'

definePageMeta({ layout: 'admin' })
useHead({ title: 'Analytics · DK Studio' })

const ranges = [7, 30, 90]
const days = ref(30)

const { data, error, refresh, status } = await useFetch(() => `/api/admin/analytics?days=${days.value}`, {
  watch: [days],
})
const loading = computed(() => status.value === 'pending')

const series = computed<{ day: string; views: number; visitors: number }[]>(() => (data.value as any)?.series ?? [])
const totals = computed(() => (data.value as any)?.totals ?? { views: 0, clicks: 0, visitors: 0, avgLoadMs: null })
const breakdowns = computed(() => (data.value as any)?.breakdowns ?? {})
const recent = computed(() => (data.value as any)?.recent ?? [])
const showAll = ref(false)
const details = (e: any) => [e.deviceType, e.screenWidth && `${e.screenWidth}×${e.screenHeight}`, e.language, e.timezone, e.loadTimeMs && `loaded in ${(e.loadTimeMs / 1000).toFixed(2)} s`].filter(Boolean).join(', ')

// ── Chart geometry ────────────────────────────────────────────
// Plain SVG rather than a charting library — this is a bar chart with one
// series, not worth shipping a dependency to the admin bundle for.
const chartH = 160
const barStep = 16
const barGap = 4
const barW = barStep - barGap
const chartW = computed(() => Math.max(series.value.length * barStep, 1))
const maxViews = computed(() => Math.max(...series.value.map((d: any) => d.views), 0))
const busiest = computed(() => series.value.find(d => d.views === maxViews.value))

function barH(v: number) {
  if (!maxViews.value) return 0
  return Math.max((v / maxViews.value) * (chartH - 8), v > 0 ? 2 : 0)
}

const yTicks = computed(() => {
  if (!maxViews.value) return []
  return [0.25, 0.5, 0.75, 1].map((f) => ({
    v: Math.round(maxViews.value * f),
    y: chartH - f * (chartH - 8),
  }))
})

// ── Breakdown panels ──────────────────────────────────────────
const panels = computed(() => [
  { title: 'Top pages', rows: breakdowns.value.pages ?? [] },
  {
    title: 'Where visits come from',
    rows: breakdowns.value.referrers ?? [],
    format: (v: string) => v || 'Typed in, or an app that does not say',
    tags: true,
  },
  {
    title: 'Countries',
    rows: breakdowns.value.countries ?? [],
    format: (v: string) => (v ? countryName(v) : 'Unknown'),
  },
  { title: 'Clicked links', rows: breakdowns.value.clickTargets ?? [], format: describeClick },
  { title: 'Devices', rows: breakdowns.value.devices ?? [] },
  { title: 'Browsers', rows: breakdowns.value.browsers ?? [] },
  { title: 'Operating systems', rows: breakdowns.value.operatingSystems ?? [] },
])

function pct(count: number, rows: { count: number }[]) {
  const max = Math.max(...rows.map((r) => r.count), 1)
  return Math.max((count / max) * 100, 2)
}

// ── Formatting ────────────────────────────────────────────────
const fmt = (n: number) => new Intl.NumberFormat().format(n ?? 0)
const fmtNum = (n: number) => fmt(n)

const regionNames =
  typeof Intl !== 'undefined' && 'DisplayNames' in Intl
    ? new Intl.DisplayNames(['en'], { type: 'region' })
    : null

function countryName(code: string) {
  try {
    return regionNames?.of(code.toUpperCase()) || code
  } catch {
    return code
  }
}

</script>

<style scoped>
.an-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 20px;
}
.an-range { display: flex; gap: 6px; }
.an-range__btn {
  border: 1px solid #bfd2cb;
  background: #fff;
  color: #274b43;
  border-radius: 8px;
  min-height: 44px;
  padding: 6px 14px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}
.an-range__btn[aria-pressed=true] { background: #12473e; border-color: #12473e; color: #fff; }
.an-body { transition: opacity .15s; }
.an-body[aria-busy=true] { opacity: .55; }
.admin-alert-error p { margin: 0 0 10px; }

.an-tile {
  background: #fff;
  border-radius: 8px;
  padding: 18px 20px;
  box-shadow: 0 1px 4px rgba(0,0,0,0.08);
  margin-bottom: 24px;
}
.row > div:has(> .an-tile) { display: flex; }
.an-tile { flex: 1; }
.an-tile__label { font-size: 14px; font-weight: 600; color: #3a554e; }
.an-tile__value { font-size: 28px; font-weight: 700; color: #133d36; margin-top: 4px; }
.an-tile__note { font-size: 12px; line-height: 1.4; color: #52645f; }

.an-chart-wrap { overflow-x: auto; }
.an-chart { width: 100%; min-width: 0; height: 160px; display: block; }
.an-chart__grid { stroke: #eee; stroke-width: 1; vector-effect: non-scaling-stroke; }
.an-chart__bar { fill: #1d5a4e; }
.an-chart__bar:hover { fill: #2f7f70; }
.an-chart__visitors { fill: var(--brand); }
.an-chart__axis {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: #52645f;
  margin-top: 6px;
}

.an-bars { margin: 0; }
.an-bar {
  position: relative;
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 7px 10px;
  font-size: 13px;
  border-radius: 4px;
  overflow: hidden;
  margin-bottom: 2px;
}
.an-bar__fill {
  position: absolute;
  inset: 0 auto 0 0;
  background: #dcebe5;
  border-radius: 4px;
}
.an-bar__label {
  position: relative;
  color: #333;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.an-bar__count { position: relative; color: #666; font-weight: 600; flex-shrink: 0; }

.an-pill {
  display: inline-block;
  background: #e2f1eb;
  color: #1d4a40;
  border-radius: 20px;
  padding: 2px 10px;
  margin-right: 4px;
  font-size: 12px;
}
.an-pill--click { background: #fdece3; color: #a8410b; }

.an-empty { color: #52645f; font-size: 14px; padding: 8px 0; }

.an-note {
  font-size: 12px;
  color: #52645f;
  line-height: 1.7;
  margin-top: 4px;
}
.an-note code { background: #eee; padding: 1px 5px; border-radius: 3px; }
.an-bars + .an-note { margin: 12px 0 0; }
.an-more { margin-top: 14px; }
.an-note code { white-space:normal; overflow-wrap:anywhere; }
.an-note .an-tag { white-space:nowrap; }
.an-header { gap:8px; }
.an-range { flex-wrap:wrap; }
@media(max-width:640px) {
  .row { margin-inline:-6px; }
  .row > div { padding-inline:6px; }
  .an-tile { padding:12px; margin-bottom:12px; }
  .an-tile__label { font-size:13px; }
  .an-tile__value { font-size:22px; }
}
</style>
