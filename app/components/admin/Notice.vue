<template>
  <div class="notice">
    <p role="status" :class="{ done: studio.message.value }">{{ studio.message.value }}</p>
    <div role="alert" :class="{ wrong: studio.problems.value.length }">
      <p v-for="problem in studio.problems.value" :key="problem">{{ problem }}</p>
    </div>
  </div>
</template>
<script setup lang="ts">
import type { Studio } from '~/composables/useStudio'
defineProps<{ studio: Studio }>()
</script>
<style scoped>
p { margin: 0; }
.done, .wrong { padding: 11px 15px; border-radius: 9px; margin-block: 10px; }
.done { background: #dff2e6; color: #14522b; }
.wrong { background: #fce9e7; color: #832620; }
.wrong p + p { margin-top: 6px; }
</style>
