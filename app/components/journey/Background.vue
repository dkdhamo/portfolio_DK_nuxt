<template>
  <JourneyStop name="background">
    <SiteBlocks group="background">
      <template #experience>
        <h2 id="background-title">{{ copy.experience }}</h2>
        <ol class="roles">
          <li v-for="entry in entries" :key="entry.id"><b>{{ entry.title }}</b><span>{{ entry.company }}</span><time>{{ entry.year }}</time></li>
        </ol>
      </template>
      <template #expertise>
        <h2 :id="blocks('background').includes('experience') ? 'expertise-title' : 'background-title'" :class="{ minor: blocks('background').includes('experience') }">{{ copy.expertise }}</h2>
        <dl class="skills"><div v-for="item in expertise" :key="item.name"><dt>{{ item.name }}</dt><dd>{{ item.stack }}</dd></div></dl>
      </template>
    </SiteBlocks>
    <p class="more"><NuxtLink prefetch-on="interaction" to="/about" data-track="cta_more_about_me">{{ copy.about }} <span aria-hidden="true">→</span></NuxtLink>
      <a :href="resume" target="_blank" rel="noopener">Resume <span aria-hidden="true">↗</span></a></p>
  </JourneyStop>
</template>

<script setup lang="ts">
import type { Homepage } from '#shared/home'
defineProps<{ entries: { id: number; title: string; company: string; year: string }[]; expertise: Homepage['expertise']; resume: string }>()
const { copy, blocks } = useSiteLayout()
</script>
