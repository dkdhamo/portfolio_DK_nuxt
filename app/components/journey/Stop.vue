<template>
  <section :id="name" class="stop" :class="{ first }" :data-stop="name" :style="{ '--sky': sky }" :aria-labelledby="name + '-title'">
    <div class="view" aria-hidden="true">
      <StillPicture :name="picture ?? name" :width="900" :height="776" :phone="!picture?.startsWith('model-')" :eager="first" :urgent="first" />
      <p v-if="hint" class="hint"><TouchText :text="hint" /></p>
    </div>
    <div class="panel"><slot /><a v-if="next" class="next" :href="'#' + next.name">Next: {{ next.label }} <span aria-hidden="true">↓</span></a></div>
  </section>
</template>

<script setup lang="ts">
import { stopsKey } from '~/composables/useJourney'
const props = defineProps<{ name: string; hint?: string; first?: boolean; sky?: string; picture?: string }>()
const sky = computed(() => props.sky ?? skyOf(props.name))
const stops = inject(stopsKey)
const next = computed(() => stops?.value[stops.value.findIndex(stop => stop.name === props.name) + 1])
</script>
