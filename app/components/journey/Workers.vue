<template>
  <JourneyStop name="workers" hint="Click a worker to stop or resume it.">
    <h2 id="workers-title">{{ stop.title }}</h2>
    <p>{{ stop.detail }}</p>
    <ul class="crew">
      <li v-for="(worker, i) in pool.workers" :key="i">
        <button type="button" :aria-pressed="!worker.on" @click="journey.toggleWorker(i)">
          <span>Worker {{ i + 1 }}</span><b>{{ worker.on ? 'Running' : 'Stopped' }}</b><em>{{ worker.on ? 'Stop' : 'Resume' }}</em>
        </button>
      </li>
    </ul>
    <p class="result" role="status">{{ message }}</p>
    <p v-if="stop.note" class="note">{{ stop.note }}</p>
  </JourneyStop>
</template>

<script setup lang="ts">
import type { StopText } from '#shared/journey'
defineProps<{ stop: StopText }>()
const journey = useJourney()
const pool = journey.pool
const message = computed(() => {
  if (pool.running === 3) return pool.stops ? 'All workers are back. The queue drains from where it stopped.' : 'Three workers keep up with new events.'
  return pool.running ? 'Fewer workers, so events wait in the queue.' : 'Everything is stopped. Events wait until a worker resumes.'
})
</script>
