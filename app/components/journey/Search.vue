<template>
  <JourneyStop name="search" hint="Click to send the search. Drag to turn.">
    <h2 id="search-title">{{ stop.title }}</h2>
    <p>{{ stop.detail }}</p>
    <div class="dial">
      <label for="values">Values to search <output for="values" aria-live="off">{{ count(bulk.values) }}</output></label>
      <input id="values" type="range" min="0" max="100" :value="position" :aria-valuetext="count(bulk.values) + ' values'" @input="pick" />
    </div>
    <dl ref="results" class="fates">
      <div :class="fate.before"><dt>Before</dt><dd>{{ words[fate.before] }}</dd></div>
      <div :class="fate.after"><dt>After</dt><dd>{{ fate.after === 'done' && bulk.refused ? 'Split and answered' : words[fate.after] }}</dd></div>
    </dl>
    <div class="moves"><button type="button" class="main" :disabled="bulk.running" @click="journey.sendSearch(); journey.show(results)">Send the search</button><JourneyStudy :slug="stop.project" /></div>
    <p v-if="stop.note" class="note">{{ stop.note }}</p>
    <p class="sr-only" role="status">{{ message }}</p>
  </JourneyStop>
</template>

<script setup lang="ts">
import type { StopText } from '#shared/journey'
import { BulkSearch } from '#shared/sims'
defineProps<{ stop: StopText }>()
const journey = useJourney()
const bulk = journey.bulk
const position = ref(100)
const results = ref<HTMLElement>()
const count = (n: number) => n.toLocaleString('en-US')
const words = { ready: 'Ready', sent: 'Searching…', refused: 'Refused', done: 'Answered' }
const fate = computed<{ before: keyof typeof words; after: keyof typeof words }>(() => {
  if (!bulk.runs) return { before: 'ready', after: 'ready' }
  // The refusal shows when the block reaches the gate, the answers when the values arrive.
  return { before: bulk.refused ? bulk.progress > .36 ? 'refused' : 'sent' : bulk.progress > .8 ? 'done' : 'sent', after: bulk.done ? 'done' : 'sent' }
})
const message = computed(() => !bulk.done ? '' : bulk.refused
  ? `With ${count(bulk.values)} values the old search was refused. The new one split them and answered.`
  : `${count(bulk.values)} values are under the limit of ${count(bulk.limit)}, so both searches answered.`)
function pick(event: Event) {
  position.value = +(event.target as HTMLInputElement).value
  journey.setValues(BulkSearch.at(position.value, bulk.most))
}
</script>
