<template>
  <nav class="trace" aria-label="Stops on this page">
    <ol>
      <li v-for="stop in stops" :key="stop.name" :class="{ here: stop.name === journey.current.value, seen: times[stop.name] }">
        <a :href="'#' + stop.name" :aria-current="stop.name === journey.current.value ? 'location' : undefined">
          {{ stop.label }}<small v-if="times[stop.name]" aria-hidden="true">{{ clock(times[stop.name]!) }}</small>
        </a>
      </li>
    </ol>
    <button v-if="available" type="button" data-3d-switch :aria-pressed="on" @click="$emit('toggle')">3D {{ on ? 'on' : 'off' }}</button>
  </nav>
</template>

<script setup lang="ts">
defineProps<{ stops: { name: string; label: string }[]; times: Record<string, number>; on: boolean; available: boolean }>()
defineEmits<{ toggle: [] }>()
const journey = useJourney()
const clock = (ms: number) => ms < 60000 ? (ms / 1000).toFixed(0) + ' s' : Math.floor(ms / 60000) + ' min ' + Math.round(ms % 60000 / 1000) + ' s'
</script>
