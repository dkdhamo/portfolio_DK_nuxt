<template>
  <JourneyStop name="tests" hint="Click the hall to switch to the load test and back.">
    <h2 id="tests-title">{{ stop.title }}</h2>
    <p>{{ stop.detail }}</p>
    <div class="dial">
      <label for="people">People online <output for="people" aria-live="off">{{ count(Math.round(crowd.shown)) }}</output></label>
      <input id="people" type="range" min="0" :max="crowd.tested" step="50" :value="crowd.goal" :aria-valuetext="count(crowd.goal) + ' people'" @input="journey.setCrowd(+($event.target as HTMLInputElement).value)" />
    </div>
    <div class="moves"><div class="switch" role="group" aria-label="How many people">
      <button type="button" :aria-pressed="crowd.goal === crowd.people" @click="show(crowd.people)">Live exam: {{ count(crowd.people) }}</button>
      <button type="button" :aria-pressed="crowd.goal === crowd.tested" @click="show(crowd.tested)">Load test: {{ count(crowd.tested) }}</button>
    </div><JourneyStudy :slug="stop.project" /></div>
    <p ref="line" class="result" role="status">{{ message }}</p>
    <p v-if="stop.note" class="note">{{ stop.note }}</p>
  </JourneyStop>
</template>

<script setup lang="ts">
import type { StopText } from '#shared/journey'
defineProps<{ stop: StopText }>()
const journey = useJourney()
const crowd = journey.crowd
const count = (n: number) => n.toLocaleString('en-US')
const line = ref<HTMLElement>()
function show(people: number) { journey.setCrowd(people); journey.show(line.value) }
const message = computed(() => {
  if (!crowd.goal) return 'The hall is empty. Let people in.'
  if (crowd.goal === crowd.people) return 'Everyone in the live exam is here.'
  if (crowd.goal < crowd.people) return 'Part of the live exam.'
  return crowd.goal === crowd.tested ? 'The full load test. Blue figures are simulated users.' : 'Beyond the live exam. Blue figures are simulated users.'
})
</script>
