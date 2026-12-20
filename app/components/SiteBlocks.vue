<template>
  <template v-for="name in blocks(group)" :key="name">
    <slot :name="name" />
  </template>
</template>

<script setup lang="ts">
import type { Group } from '#shared/layout'
defineProps<{group:Group}>()
const { blocks } = useSiteLayout()
</script>
