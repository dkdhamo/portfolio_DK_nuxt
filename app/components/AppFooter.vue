<template>
  <footer class="site-footer">
    <SiteBlocks group="footer">
      <template #identity><p><b>{{ copy.identity }}</b> {{ copy.alias }}</p></template>
      <template #links>
        <ul v-if="route.path !== '/'" class="onward">
          <li v-if="route.path !== '/contact'"><NuxtLink prefetch-on="interaction" to="/contact" data-track="cta_get_in_touch">Contact</NuxtLink></li>
          <li><a :href="resumeUrl(info?.cvUrl)" target="_blank" rel="noopener">Resume <span aria-hidden="true">↗</span></a></li>
          <li v-if="info?.linkedinUrl"><a :href="info.linkedinUrl" target="_blank" rel="noopener" data-track="social:linkedin">LinkedIn&nbsp;<span aria-hidden="true">↗</span></a></li>
          <li v-if="info?.githubUrl"><a :href="info.githubUrl" target="_blank" rel="noopener" data-track="social:github">GitHub&nbsp;<span aria-hidden="true">↗</span></a></li>
          <li v-for="link in links" :key="link.url"><a :href="link.url" target="_blank" rel="noopener">{{ link.label }}&nbsp;<span aria-hidden="true">↗</span></a></li>
        </ul>
      </template>
      <template #copyright><p>&copy; {{ today.slice(0, 4) }} {{ copy.copyright }}</p></template>
    </SiteBlocks>
  </footer>
</template>

<script setup lang="ts">
import { resumeUrl } from '#shared/resume'

const { copy, links } = useSiteLayout()
const route = useRoute()
const { data } = await useFetch('/api/content/personal', piece('personal'))
const info = computed(() => data.value?.info)
const today = useToday()
</script>

<style scoped>
.site-footer { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 6px 24px; padding: 18px max(var(--gutter), (100% - 1440px) / 2 + var(--gutter)); font-size: .9375rem; color: #c3cdc9; border-top: 1px solid #ffffff1c; }
p { margin: 0; }
b { color: var(--paper); font-weight: 600; }
ul { list-style: none; display: flex; flex-wrap: wrap; gap: 0 min(22px, 5vw); margin: 0; padding: 0; }
a { display: inline-block; min-height: 44px; padding-block: 10px; color: var(--paper); font-weight: 600; text-decoration: underline; text-decoration-color: var(--brand); text-decoration-thickness: 2px; text-underline-offset: 6px; }
a:hover { color: var(--brand-soft); }
</style>
