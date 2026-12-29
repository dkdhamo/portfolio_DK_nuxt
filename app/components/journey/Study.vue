<template>
  <NuxtLink v-if="title" prefetch-on="interaction" :to="'/portfolio/' + slug" :data-track="'case_study:' + slug">Read the case study<span class="sr-only">: {{ title }}</span> <span aria-hidden="true">→</span></NuxtLink>
</template>

<script setup lang="ts">
import { publishedKey } from '~/composables/useJourney'
const props = defineProps<{ slug: string }>()
/** Hidden or deleted projects lose their link, so a stop never leads to a missing page. */
const published = inject(publishedKey)
const title = computed(() => published?.value.get(props.slug))
</script>
