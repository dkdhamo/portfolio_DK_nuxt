<template>
  <nav ref="bar" class="trace" aria-label="Stops on this page" @keydown.esc="close">
    <button type="button" class="where" :aria-expanded="open" aria-controls="stop-list" @click="open = !open">
      <small>{{ place + 1 }}/{{ stops.length }}</small> <span>{{ stops[place]?.label }}</span>
      <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" stroke-width="2" /></svg>
    </button>
    <div class="ticks" aria-hidden="true"><i v-for="stop in stops" :key="stop.name" :class="{ here: stop.name === journey.current.value, seen: times[stop.name] }" /></div>
    <ol id="stop-list" :class="{ open }">
      <li v-for="stop in stops" :key="stop.name" :class="{ part: stop.part, here: stop.name === journey.current.value, seen: times[stop.name] }">
        <a :href="'#' + stop.name" :title="stop.part ? stop.label : undefined" :aria-current="stop.name === journey.current.value ? 'location' : undefined" @click="open = false">
          <span>{{ stop.label }}</span><small v-if="times[stop.name]" aria-hidden="true">{{ clock(times[stop.name]!) }}</small>
        </a>
      </li>
    </ol>
    <button v-if="available" type="button" class="depth" data-3d-switch :aria-pressed="on" @click="$emit('toggle')">3D {{ on ? 'on' : 'off' }}</button>
  </nav>
</template>

<script setup lang="ts">
const props = defineProps<{ stops: { name: string; label: string; part?: boolean }[]; times: Record<string, number>; on: boolean; available: boolean }>()
defineEmits<{ toggle: [] }>()
const journey = useJourney()
const bar = ref<HTMLElement>()
/** On phones and tablets the stops are a list behind one button. */
const open = ref(false)
const place = computed(() => Math.max(0, props.stops.findIndex(stop => stop.name === journey.current.value)))
function close() {
  if (!open.value) return
  open.value = false
  bar.value?.querySelector<HTMLElement>('.where')?.focus()
}
function outside(event: Event) { if (!(event.target instanceof Node && bar.value?.contains(event.target))) open.value = false }
onMounted(() => addEventListener('pointerdown', outside))
onBeforeUnmount(() => removeEventListener('pointerdown', outside))
</script>
