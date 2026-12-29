<template><template v-for="(part, i) in text.split(/(\S+-\S+)/)" :key="i"><span v-if="i % 2">{{ part }}</span><template v-else>{{ part }}</template></template></template>

<script setup lang="ts">
/** A title that breaks only between words. Browsers also end a line after a hyphen: "Multi-vendor E-" and then "commerce Platform". */
defineProps<{ text: string }>()
</script>

<style scoped>
span { display: inline-block; max-width: 100%; }
</style>
