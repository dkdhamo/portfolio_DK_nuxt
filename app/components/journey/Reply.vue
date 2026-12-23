<template>
  <JourneyStop name="connect" hint="Click the envelope to write to me.">
    <h2 id="connect-title">{{ copy.reply }}</h2>
    <p>{{ copy.replyNote }}</p>
    <div class="moves"><NuxtLink class="main" to="/contact" data-track="cta_get_in_touch">{{ copy.contact }}</NuxtLink>
      <a v-if="email" :href="'mailto:' + email">{{ email }}</a></div>
    <div v-if="visited.length > 1" class="receipt">
      <h3>Your trace</h3>
      <ol><li v-for="item in visited" :key="item.name"><span>{{ item.label }}</span><i :style="{ width: Math.max(2, item.ms / longest * 100) + '%' }" /><b>{{ (item.ms / 1000).toFixed(0) }} s</b></li></ol>
      <small>Measured in your browser and not saved.</small>
    </div>
    <p class="more"><SiteBlocks group="connect">
      <template #about><NuxtLink prefetch-on="interaction" to="/about">{{ copy.about }}</NuxtLink></template>
      <template #linkedin><a v-if="linkedin" :href="linkedin" target="_blank" rel="noopener" data-track="social:linkedin">LinkedIn <span aria-hidden="true">↗</span></a></template>
      <template #github><a v-if="github" :href="github" target="_blank" rel="noopener" data-track="social:github">GitHub <span aria-hidden="true">↗</span></a></template>
    </SiteBlocks>
      <a v-for="link in links" :key="link.url" :href="link.url" target="_blank" rel="noopener">{{ link.label }} <span aria-hidden="true">↗</span></a></p>
  </JourneyStop>
</template>

<script setup lang="ts">
const props = defineProps<{ stops: { name: string; label: string }[]; times: Record<string, number>; email?: string; linkedin?: string | null; github?: string | null }>()
const { copy, links } = useSiteLayout()
const visited = computed(() => props.stops.map(stop => ({ ...stop, ms: props.times[stop.name] ?? 0 })).filter(stop => stop.ms >= 500))
const longest = computed(() => Math.max(...visited.value.map(stop => stop.ms)))
</script>
