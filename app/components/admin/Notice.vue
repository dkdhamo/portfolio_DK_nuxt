<template>
  <div class="notice" :class="{ follows }">
    <p role="status" :class="{ done: studio.message.value }">{{ studio.message.value }}</p>
    <div role="alert" :class="{ wrong: studio.problems.value.length }">
      <p v-for="problem in studio.problems.value" :key="problem">{{ problem }}</p>
    </div>
  </div>
</template>
<script setup lang="ts">
import type { Studio } from '~/composables/useStudio'
const props = defineProps<{ studio: Studio }>()
/** The button may be far below, so its answer follows the screen. Good news stops doing so after a while. */
const follows = ref(false)
let rest: ReturnType<typeof setTimeout> | undefined
watch(() => [props.studio.message.value, props.studio.problems.value.length] as const, ([message, problems]) => {
  clearTimeout(rest)
  follows.value = !!message || problems > 0
  if (message) rest = setTimeout(() => { follows.value = false }, 8000)
})
onBeforeUnmount(() => clearTimeout(rest))
</script>
<style scoped>
p { margin: 0; }
.done, .wrong { padding: 11px 15px; border-radius: 9px; margin-block: 10px; }
.done { background: #dff2e6; color: #14522b; }
.wrong { background: #fce9e7; color: #832620; }
.wrong { max-height: 40vh; overflow-y: auto; }
.wrong p + p { margin-top: 6px; }
.follows { position: sticky; top: 8px; z-index: 5; }
.follows :is(.done, .wrong) { box-shadow: 0 6px 22px #132e2640; }
/* Below the bar that small screens have at the top. */
@media (max-width: 1024px) { .follows { top: 68px; } }
</style>
