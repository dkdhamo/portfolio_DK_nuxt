<template>
  <svg width="1em" height="1em" viewBox="0 0 1792 1792" aria-hidden="true" focusable="false">
    <use :href="'/icons/profile.svg#' + name" />
  </svg>
</template>

<script setup lang="ts">
defineProps<{ name: 'map-marker' | 'envelope-open' | 'phone-square' | 'linkedin' | 'github' | 'briefcase' | 'graduation-cap' }>()
</script>

<style scoped>
svg { fill: currentColor; vertical-align: -.12em; flex-shrink: 0; }
</style>
