<template>
  <JourneyStop name="connect" hint="Click the envelope to write to me.">
    <h2 id="connect-title">{{ copy.reply }}</h2>
    <p>{{ copy.replyNote }}</p>
    <div class="moves"><NuxtLink class="main" to="/contact" data-track="cta_get_in_touch">{{ copy.contact }}</NuxtLink>
      <a v-if="email" :href="'mailto:' + email">{{ email }}</a></div>
    <div v-if="visited.length > 1" class="receipt">
      <h3>What your request did</h3>
      <dl v-if="lines.length"><div v-for="line in lines" :key="line.did"><dt>{{ line.did }}</dt><dd>{{ line.result }}</dd></div></dl>
      <p v-else>It passed through without stopping. Go back and press something: every machine works.</p>
      <div class="spent" aria-hidden="true"><i v-for="item in visited" :key="item.name" :style="{ flexGrow: item.ms }" /></div>
      <small>{{ clock(total) }} on this page, most of it at {{ longest.label }}. Not saved or sent.</small>
    </div>
    <p class="more"><SiteBlocks group="connect">
      <template #about><NuxtLink prefetch-on="interaction" to="/about">{{ copy.about }}&nbsp;<span aria-hidden="true">→</span></NuxtLink></template>
      <template #linkedin><a v-if="linkedin" :href="linkedin" target="_blank" rel="noopener" data-track="social:linkedin">LinkedIn <span aria-hidden="true">↗</span></a></template>
      <template #github><a v-if="github" :href="github" target="_blank" rel="noopener" data-track="social:github">GitHub <span aria-hidden="true">↗</span></a></template>
    </SiteBlocks>
      <a v-for="link in links" :key="link.url" :href="link.url" target="_blank" rel="noopener">{{ link.label }}&nbsp;<span aria-hidden="true">↗</span></a></p>
  </JourneyStop>
</template>

<script setup lang="ts">
import { receipt } from '#shared/journey'
const props = defineProps<{ stops: { name: string; label: string }[]; times: Record<string, number>; email?: string; linkedin?: string | null; github?: string | null }>()
const { copy, links } = useSiteLayout()
const journey = useJourney()
const lines = computed(() => receipt({ ...journey.deeds, aside: journey.pool.aside }))
const visited = computed(() => props.stops.map(stop => ({ ...stop, ms: props.times[stop.name] ?? 0 })).filter(stop => stop.ms >= 500))
const longest = computed(() => visited.value.reduce((a, b) => b.ms > a.ms ? b : a))
const total = computed(() => visited.value.reduce((sum, stop) => sum + stop.ms, 0))
</script>
