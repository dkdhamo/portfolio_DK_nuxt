<template>
  <JourneyStop name="workers" hint="Click a worker to stop or resume it.">
    <h2 id="workers-title">{{ stop.title }}</h2>
    <p>{{ stop.detail }}</p>
    <ul class="crew">
      <li v-for="(worker, i) in pool.workers" :key="i">
        <button type="button" :class="{ off: !worker.on }" @click="journey.toggleWorker(i); journey.show(line)">
          <span>Worker {{ i + 1 }}</span><b>{{ !worker.on ? 'Stopped' : worker.bad ? 'Try ' + worker.tries + ' of 3' : 'Running' }}</b><em>{{ worker.on ? 'Stop' : 'Resume' }}</em>
        </button>
      </li>
    </ul>
    <div class="moves"><button type="button" class="main" :disabled="pool.trying" @click="journey.sendBad(); journey.show(line)">Send a bad event</button><JourneyStudy :slug="stop.project" /></div>
    <p ref="line" class="result" role="status">{{ message }}</p>
    <p v-if="stop.note" class="note">{{ stop.note }}</p>
  </JourneyStop>
</template>

<script setup lang="ts">
import type { StopText } from '#shared/journey'
defineProps<{ stop: StopText }>()
const journey = useJourney()
const pool = journey.pool
const line = ref<HTMLElement>()
const message = computed(() => {
  if (pool.trying) return pool.running ? 'The bad event fails. One worker tries it again while the others carry on.' : 'Everything is stopped. The bad event waits too.'
  if (pool.running === 3 && pool.aside && !pool.stops) return `Set aside after three tries: ${pool.aside}. It waits in a dead-letter queue and nothing else stopped.`
  if (pool.running === 3) return pool.stops ? 'All workers are back. The queue drains from where it stopped.' : 'Three workers keep up with new events.'
  return pool.running ? 'Fewer workers, so events wait in the queue.' : 'Everything is stopped. Events wait until a worker resumes.'
})
</script>
