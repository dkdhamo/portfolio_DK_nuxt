<template>
  <JourneyStop name="search" hint="Click the lanes to race. Drag to turn.">
    <h2 id="search-title">{{ stop.title }}</h2>
    <p>{{ stop.detail }}</p>
    <dl class="race">
      <div><dt>Before</dt><dd><i :style="{ width: share(times.before) }" /><b>{{ Math.round(times.before) }} ms</b></dd></div>
      <div class="after"><dt>After</dt><dd><i :style="{ width: share(times.after) }" /><b>{{ Math.round(times.after) }} ms</b></dd></div>
    </dl>
    <div class="moves">
      <button type="button" class="main" @click="journey.startRace()">Race at real speed</button>
      <button type="button" @click="journey.startRace(5)">Slow it down 5×</button>
    </div>
    <p v-if="stop.note" class="note">{{ stop.note }}</p>
    <p class="sr-only" role="status">{{ race.done ? `The new search finished in ${race.after} ms. The old one took ${race.before} ms.` : '' }}</p>
  </JourneyStop>
</template>

<script setup lang="ts">
import type { StopText } from '#shared/journey'
defineProps<{ stop: StopText }>()
const journey = useJourney()
const race = journey.race
const times = computed(() => race.runs ? { before: race.beforeTime, after: race.afterTime } : { before: race.before, after: race.after })
const share = (ms: number) => ms / race.before * 100 + '%'
</script>
