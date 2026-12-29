<template>
  <JourneyStop name="projects" hint="Drag to browse. Click the front model to open it.">
    <h2 id="projects-title">{{ copy.work }}</h2>
    <ul ref="list" class="picks">
      <li v-for="(project, i) in projects" :key="project.slug" :class="{ open: i === journey.chosen.value }">
        <button type="button" :aria-expanded="i === journey.chosen.value" @click="open(i, $event)">
          <span><WholeWords :text="project.title" /></span><small>{{ project.employer || project.meta.context }}</small>
        </button>
        <div v-show="i === journey.chosen.value">
          <p>{{ project.summary }}</p>
          <NuxtLink prefetch-on="interaction" :to="'/portfolio/' + project.slug" :data-track="'case_study:' + project.slug">Read the case study<span class="sr-only">: {{ project.title }}</span> <span aria-hidden="true">→</span></NuxtLink>
        </div>
      </li>
    </ul>
    <p v-if="!projects.length">Projects are on their way.</p>
    <p class="more"><NuxtLink prefetch-on="interaction" to="/portfolio">{{ total > projects.length ? 'See all ' + total + ' projects' : 'Compare all projects' }}&nbsp;<span aria-hidden="true">→</span></NuxtLink></p>
  </JourneyStop>
</template>

<script setup lang="ts">
import type { ProjectMeta } from '#shared/projectMeta'
const props = defineProps<{ projects: { slug: string; title: string; summary: string; employer?: string; meta: ProjectMeta }[]; total: number }>()
const { copy } = useSiteLayout()
const journey = useJourney()
const list = ref<HTMLElement>()
let pressed = false
/** The project that was open closes. Below the scene of a phone, that would pull the pressed line up behind it, so it stays under the finger. */
async function open(index: number, event: Event) {
  const line = event.currentTarget as HTMLElement, before = line.getBoundingClientRect().top
  pressed = true
  journey.choose(index)
  await nextTick()
  pressed = false
  if (getComputedStyle(line).getPropertyValue('--band')) scrollBy({ top: line.getBoundingClientRect().top - before, behavior: 'instant' })
  journey.show(line.parentElement)
}
/** After Back or a reload, the project that was open is open again. The page from the server starts with the first one. */
onMounted(async () => {
  pressed = true
  journey.chosen.value = Math.min(placeInHistory()?.chosen ?? 0, Math.max(0, props.projects.length - 1))
  await nextTick()
  pressed = false
})
// The scene can choose a project too.
watch(journey.chosen, index => { if (!pressed) journey.show(list.value?.children[index]) })
</script>
