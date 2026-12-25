<template>
  <JourneyStop name="projects" hint="Drag to browse. Click the front model to open it.">
    <h2 id="projects-title">{{ copy.work }}</h2>
    <ul class="picks">
      <li v-for="(project, i) in projects" :key="project.slug" :class="{ open: i === journey.chosen.value }">
        <button type="button" :aria-expanded="i === journey.chosen.value" @click="journey.choose(i)">
          {{ project.title }}<small>{{ project.employer || project.meta.context }}</small>
        </button>
        <div v-show="i === journey.chosen.value">
          <p>{{ project.summary }}</p>
          <NuxtLink prefetch-on="interaction" :to="'/portfolio/' + project.slug" :data-track="'case_study:' + project.slug">Read the case study <span aria-hidden="true">→</span></NuxtLink>
        </div>
      </li>
    </ul>
    <p v-if="!projects.length">Projects are on their way.</p>
    <p class="more"><NuxtLink prefetch-on="interaction" to="/portfolio">{{ total > projects.length ? 'See all ' + total + ' projects' : 'Compare all projects' }} <span aria-hidden="true">→</span></NuxtLink></p>
  </JourneyStop>
</template>

<script setup lang="ts">
import type { ProjectMeta } from '#shared/projectMeta'
defineProps<{ projects: { slug: string; title: string; summary: string; employer?: string; meta: ProjectMeta }[]; total: number }>()
const { copy } = useSiteLayout()
const journey = useJourney()
</script>
