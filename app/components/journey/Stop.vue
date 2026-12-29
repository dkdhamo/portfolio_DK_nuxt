<template>
  <section :id="name" class="stop" :class="{ first }" :data-stop="name" tabindex="-1" :style="{ '--sky': sky }" :aria-labelledby="name + '-title'">
    <div class="view" aria-hidden="true">
      <StillPicture :name="file" :width="model ? 512 : 900" :height="model ? 384 : 776" :phone="!model" :eager="first" :urgent="first" />
      <p v-if="hint" class="hint"><TouchText :text="hint" /></p>
    </div>
    <div class="panel"><slot /><a v-if="next" class="next" :href="'#' + next.name">Next: {{ next.label }}&nbsp;<span aria-hidden="true">↓</span></a></div>
  </section>
</template>

<script setup lang="ts">
import { stopsKey } from '~/composables/useJourney'
const props = defineProps<{ name: string; hint?: string; first?: boolean; sky?: string; picture?: string }>()
/** A project added in the admin has no picture of its own yet. It shows the one of its model, which has another shape. */
const model = computed(() => !!props.picture?.startsWith('model-'))
const sky = computed(() => props.sky ?? skyOf(props.name))
const stops = inject(stopsKey)
const place = computed(() => stops?.value.findIndex(stop => stop.name === props.name) ?? -1)
const next = computed(() => stops?.value[place.value + 1])
/** Names and numbers in a picture come from the day it was drawn. After a change in the admin the one without them is right. */
const file = computed(() => props.picture ?? props.name + (stops?.value[place.value]?.outdated ? '-plain' : ''))
</script>
