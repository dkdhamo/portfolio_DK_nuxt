<template><span class="by-mouse">{{ text }}</span><span class="by-touch">{{ text.replace(/\bClick/g, 'Tap').replace(/\bclick/g, 'tap').replace(/\bDrag\b/g, 'Swipe').replace(/\bdrag\b/g, 'swipe') }}</span></template>

<script setup lang="ts">
/** A short instruction that says "tap" on touch screens and "click" elsewhere. */
defineProps<{ text: string }>()
</script>
