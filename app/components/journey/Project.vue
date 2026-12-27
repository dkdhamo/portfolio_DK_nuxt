<template>
  <JourneyStop :name="name" :sky="modelSky(project.meta.model)" :picture="picture" :hint="flow ? 'Click a part to send your request there.' : 'Drag to turn.'">
    <p class="kicker">{{ workedOn(project.meta.context, project.employer) }}<span>Project {{ place }} of {{ of }}</span></p>
    <h2 :id="name + '-title'"><template v-for="(word, i) in project.title.split(' ')" :key="i"><span class="word">{{ word }}</span>{{ ' ' }}</template></h2>
    <p>{{ project.summary }}</p>
    <div v-if="flow" class="walk">
      <ol aria-hidden="true"><li v-for="(stage, i) in flow.stages" :key="i" :class="{ lit: i === flow.trace[step]!.stage }">{{ stage.label }}</li></ol>
      <p aria-live="polite" aria-atomic="true"><small>Step {{ step + 1 }} of {{ flow.trace.length }}</small>{{ flow.trace[step]!.event }}</p>
    </div>
    <div class="moves">
      <button v-if="flow" type="button" class="main" @click="journey.step(project.slug, flow.trace.length)">{{ step === flow.trace.length - 1 ? 'Start again' : 'Next step' }}</button>
      <NuxtLink prefetch-on="interaction" :to="'/portfolio/' + project.slug" :data-track="'case_study:' + project.slug">Read the case study <span aria-hidden="true">→</span></NuxtLink>
    </div>
    <p class="note"><template v-if="flow">A simplified example of how it works. </template><a v-if="after" :href="'#' + after">Skip the projects</a></p>
  </JourneyStop>
</template>

<script setup lang="ts">
import type { ProjectStop } from '~/composables/useJourney'
import { hasPicture } from '#shared/projectMeta'
import { workedOn } from '#shared/career'
const props = defineProps<{ name: string; project: ProjectStop; place: number; of: number; /** The first stop after the projects. */ after?: string }>()
const journey = useJourney()
const flow = computed(() => props.project.flow)
const step = computed(() => Math.min(journey.steps[props.project.slug] ?? 0, (flow.value?.trace.length ?? 1) - 1))
/** Projects added in the admin show their model until 3D runs. */
const picture = computed(() => hasPicture(props.project.origin, props.project.meta.model) ? 'project-' + props.project.origin : 'model-' + props.project.meta.model)
</script>
