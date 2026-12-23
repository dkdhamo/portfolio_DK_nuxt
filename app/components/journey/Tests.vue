<template>
  <JourneyStop name="tests" hint="Click the wall to send the bugs.">
    <h2 id="tests-title">{{ stop.title }}</h2>
    <p>{{ stop.detail }}</p>
    <div class="moves">
      <div class="switch" role="group" aria-label="Test coverage">
        <button v-for="value in [wall.before, wall.after]" :key="value" type="button" :aria-pressed="wall.coverage === value" @click="journey.setCoverage(value)">{{ value }}%</button>
      </div>
      <button type="button" class="main" :disabled="wall.running" @click="journey.fire()">Send 20 bugs</button>
    </div>
    <p class="result" role="status">{{ message }}</p>
    <p v-if="stop.note" class="note">{{ stop.note }}</p>
  </JourneyStop>
</template>

<script setup lang="ts">
import type { StopText } from '#shared/journey'
defineProps<{ stop: StopText }>()
const journey = useJourney()
const wall = journey.wall
const message = computed(() => {
  if (wall.running) return 'Testing…'
  if (!wall.done) return wall.results[wall.before] !== undefined && wall.coverage === wall.after
    ? `At ${wall.before}% the wall caught ${wall.results[wall.before]}. Send the same bugs again.` : 'Filled squares are code the tests cover.'
  const other = wall.coverage === wall.before ? wall.after : wall.before
  const compare = wall.results[other]
  return `Caught ${wall.caught} of ${wall.shots.length} at ${wall.coverage}%.` + (compare === undefined ? ` Now try ${other}%.` : ` At ${other}% it was ${compare}.`)
})
</script>
