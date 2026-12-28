<template>
  <div class="journey" :class="{ live: journey.live.value }">
    <JourneyStage :stops="names" :content="content" :wanted="wanted" :force="force" @act="act" @failed="fail" @taken="taken" />
    <JourneyTrace :stops="stops" :times="times" :on="wanted" :available="home.world.enabled && !failed" @toggle="toggle" />
    <template v-for="name in names" :key="name">
      <JourneyStop v-if="name === 'intro'" name="intro" first hint="Drag to turn. Click to send your request.">
        <SiteBlocks group="hero">
          <template #portrait><img v-if="photo" class="face" :src="photo" alt="" width="72" height="72" /></template>
          <template #introduction>
            <p class="role">{{ role }}<span v-if="years || employer"><template v-if="years">{{ years }}+ years<i> of experience</i>{{ employer ? ', ' : '' }}</template>{{ employer }}</span></p>
            <h1 id="intro-title" translate="no">{{ firstName }} {{ lastName }}</h1>
            <p class="lead">{{ tagline }}</p>
            <form v-if="names.includes('ai')" class="request" method="dialog" @submit.prevent="launch">
              <label for="request">{{ copy.ask }}</label>
              <div><input id="request" v-model="question" type="text" maxlength="120" autocomplete="off" enterkeyhint="send" :placeholder="example" />
                <button type="submit">{{ copy.launch }}</button></div>
            </form>
            <div class="moves">
              <SiteBlocks group="actions">
                <template #projects><NuxtLink prefetch-on="interaction" to="/portfolio" data-track="cta_explore_work">{{ copy.projects }}</NuxtLink></template>
                <template #contact><NuxtLink prefetch-on="interaction" to="/contact" data-track="cta_get_in_touch">{{ copy.contact }}</NuxtLink></template>
              </SiteBlocks>
              <a :href="resume" target="_blank" rel="noopener">Resume <span aria-hidden="true">↗</span></a>
            </div>
            <ul class="tools" aria-label="Main technologies" translate="no"><li v-for="tool in home.technologies" :key="tool">{{ tool }}</li></ul>
          </template>
        </SiteBlocks>
      </JourneyStop>
      <JourneySearch v-else-if="name === 'search'" :stop="home.stops.search" />
      <JourneyWorkers v-else-if="name === 'workers'" :stop="home.stops.workers" />
      <JourneyTests v-else-if="name === 'tests'" :stop="home.stops.tests" />
      <JourneyAsk v-else-if="name === 'ai'" ref="asker" :stop="home.stops.ai" :home="home" :sent="sent" :facts="facts" />
      <JourneyProjects v-else-if="name === 'projects'" :projects="projects" :total="projectsFetch.data.value?.length ?? 0" />
      <JourneyProject v-else-if="scenes[name]" :name="name" :project="scenes[name]!" :place="Object.keys(scenes).indexOf(name) + 1" :of="Object.keys(scenes).length" :after="afterScenes" />
      <JourneyBackground v-else-if="name === 'background'" :entries="entries" :expertise="home.expertise" :resume="resume" />
      <JourneyReply v-else-if="name === 'connect'" :stops="stops" :times="times" :email="info?.contactEmail" :linkedin="info?.linkedinUrl" :github="info?.githubUrl" />
    </template>
  </div>
</template>

<script setup lang="ts">
import '~/assets/css/journey.css'
import { homepageIntro } from '#shared/intro'
import { careerSteps, yearsWorked } from '#shared/career'
import { outdatedStills } from '#shared/journey'
import { resumeUrl } from '#shared/resume'
import { originOf, projectMeta } from '#shared/projectMeta'
import { projectScenes, stepAt } from '#shared/scenes'
import { walkthrough } from '#shared/architecture'
import { defaultHome, type Homepage } from '#shared/home'
import { answerAbout, type Facts } from '#shared/answers'
import type { Act } from '~/world/stations'
import { createJourney, journeyKey, publishedKey, stopsKey, type ProjectStop } from '~/composables/useJourney'

const { blocks, copy } = useSiteLayout()
const BASE = SITE_URL
const [{ data }, skillsFetch, experienceFetch, projectsFetch, homeFetch] = await Promise.all([
  useFetch('/api/content/personal', piece('personal')),
  useFetch('/api/content/skills', piece('skills')),
  useFetch('/api/content/experience', piece('experience')),
  useFetch('/api/projects', piece('projects')),
  useNuxtData<Homepage>('published-home'),
])
needs('skills', 'experience', 'projects')
const home = computed<Homepage>(() => homeFetch.data.value ?? defaultHome())
const info = computed(() => data.value?.info)
const firstName = computed(() => info.value?.firstName?.trim() || 'Dhamodhara')
const lastName = computed(() => info.value?.lastName?.trim() || 'Kannan')
const fullName = computed(() => [firstName.value, lastName.value].join(' '))
const intro = computed(() => homepageIntro(info.value))
const role = computed(() => intro.value.role)
const today = useToday()
const years = computed(() => yearsWorked(entries.value, today.value))
/** "Engineer at Company, City" becomes "now at Company, City", because the role is already there. */
const employer = computed(() => {
  const now = info.value?.currentRole?.trim() ?? ''
  const place = now.split(/ at (.+)/)[1]
  return place ? (years.value ? 'now at ' : 'Now at ') + place : now === role.value ? '' : now
})
const tagline = computed(() => intro.value.tagline)
const resume = computed(() => resumeUrl(info.value?.cvUrl))
const entries = computed(() => experienceFetch.data.value ?? [])
/** The wheel stays readable with six models. The projects page shows them all. */
const allProjects = computed<ProjectStop[]>(() => (projectsFetch.data.value ?? []).map(project => ({
  slug: project.slug, origin: originOf(project.slug, project.presentation), title: project.title, summary: project.summary, employer: project.employer,
  meta: projectMeta(project.slug, project.projectType, project.presentation), flow: walkthrough(project.slug, project.presentation),
})))
const projects = computed(() => allProjects.value.slice(0, 6))
/** Projects with their own stop, chosen and ordered in the Site editor. */
const scenes = computed(() => Object.fromEntries(
  projectScenes(home.value.scenes, allProjects.value.map(project => project.slug), home.value.stops, blocks('homepage'))
    .filter(item => item.shown).map(item => ['project-' + item.project, allProjects.value.find(project => project.slug === item.project)!])))
/** The assistant answers questions about DK from these texts only. */
const facts = computed<Facts>(() => ({
  name: fullName.value, role: role.value, tagline: tagline.value, city: info.value?.city ?? '', email: info.value?.contactEmail ?? '', phone: info.value?.phone ?? '',
  links: [{ name: 'LinkedIn', url: info.value?.linkedinUrl ?? '' }, { name: 'GitHub', url: info.value?.githubUrl ?? '' }], openTo: copy.value.replyNote,
  jobs: entries.value, results: data.value?.highlights ?? [], main: home.value.technologies, skills: skillsFetch.data.value ?? [], projects: projectsFetch.data.value ?? [],
}))
const image = useImage()
const photo = computed(() => {
  const src = info.value?.profileImageUrl || '/img/blog/edited_pp.jpg'
  return src.startsWith('/img/') ? image(src, { width: 216, height: 216, format: 'webp', quality: 76 }) : src
})

// ── The journey ──
const journey = createJourney(home.value.world)
provide(journeyKey, journey)
provide(publishedKey, computed(() => new Map((projectsFetch.data.value ?? []).map(project => [project.slug, project.title]))))
// The admin preview changes these while the page is open.
watch(() => home.value.world, settings => { journey.configure(settings); if (!settings.enabled) wanted.value = false }, { deep: true })
const labels = computed<Record<string, string>>(() => ({
  intro: 'Start', projects: copy.value.work, background: 'Background', connect: 'Contact',
  ...Object.fromEntries(Object.entries(home.value.stops).map(([key, stop]) => [key, stop.label])),
}))
const names = computed(() => blocks('homepage').flatMap(name => name === 'scenes' ? Object.keys(scenes.value) : [name]))
const steps = computed(() => careerSteps(entries.value))
const old = computed(() => outdatedStills(home.value.world, steps.value))
const stops = computed(() => names.value.map(name => scenes.value[name] ? { name, label: scenes.value[name]!.title, part: true } : { name, label: labels.value[name]!, outdated: old.value.includes(name) }))
const afterScenes = computed(() => { const list = blocks('homepage'); return list[list.indexOf('scenes') + 1] })
provide(stopsKey, stops)
const content = computed(() => ({
  projects: projects.value.map(project => ({ title: project.title, model: project.meta.model })),
  roles: steps.value,
  scenes: Object.fromEntries(Object.entries(scenes.value).map(([name, { slug, meta, flow }]) => [name, { slug, model: meta.model, flow }])),
  idle: home.value.world.idleMotion,
}))

const question = ref('')
/** What an empty field sends: a skill that the assistant knows. A short name also fits on a small phone. */
const example = computed(() => [...home.value.technologies].sort((a, b) => a.length - b.length).map(tool => `Do you know ${tool}?`).find(text => answerAbout(text, facts.value)) ?? home.value.passages[0]?.question ?? '')
const sent = ref('')
const early = useEarlyText({ question: '#request' })
onMounted(() => { if (early.question) question.value = early.question })
async function launch() {
  const answers = names.value.includes('ai'), typed = question.value.trim(), text = answers ? typed || example.value : ''
  journey.words.value = text
  // The same question can be sent again.
  sent.value = ''
  // A typed question leads to its answer, an empty field to the first stop.
  go(answers && typed ? 'ai' : names.value[1])
  await nextTick()
  sent.value = text
}
function go(name?: string) {
  if (!name) return
  const stop = document.getElementById(name)
  if (!stop) return
  journey.heading = name
  stop.scrollIntoView({ behavior: journey.reduced.value ? 'auto' : 'smooth' })
  // The focus goes along. This closes a phone's keyboard, and the Tab key and screen readers continue at that stop.
  stop.focus({ preventScroll: true })
}
const asker = ref<{ useTool: (index: number) => void }[] | { useTool: (index: number) => void }>()
function act({ name, value = 0 }: Act) {
  if (name === 'launch') launch()
  if (name === 'bulk') journey.sendSearch()
  if (name === 'worker') journey.toggleWorker(value)
  if (name === 'crowd') journey.setCrowd(journey.crowd.goal === journey.crowd.people ? journey.crowd.tested : journey.crowd.people)
  if (name === 'ask') (Array.isArray(asker.value) ? asker.value[0] : asker.value)?.useTool(value)
  if (name === 'turn') { const count = projects.value.length; if (count) journey.choose((journey.chosen.value + value + count) % count) }
  const scene = scenes.value[journey.current.value]
  if (name === 'step' && scene?.flow) journey.step(scene.slug, scene.flow.trace.length)
  if (name === 'stage' && scene?.flow) journey.step(scene.slug, scene.flow.trace.length, stepAt(scene.flow.trace, journey.steps[scene.slug] ?? 0, value))
  if (name === 'reply') navigateTo('/contact')
  if (name === 'project') {
    if (journey.chosen.value === value) navigateTo('/portfolio/' + projects.value[value]?.slug)
    else journey.choose(value)
  }
}

// ── When to load 3D ──
const { wanted, force, failed, toggle, fail, taken } = use3D(() => home.value.world.enabled, { quiet: true })
const times = reactive<Record<string, number>>({})
let timer: ReturnType<typeof setInterval> | undefined
onMounted(() => {
  timer = setInterval(() => {
    if (!document.hidden) times[journey.current.value] = (times[journey.current.value] ?? 0) + 500
  }, 500)
})
onBeforeUnmount(() => { clearInterval(timer) })

const ogImage = computed(() => absoluteUrl(info.value?.profileImageUrl || '/img/blog/edited_pp.jpg'))
const seoTitle = computed(() => home.value.seo?.title.trim() || `${fullName.value} (DK), ${role.value}`)
const seoDescription = computed(() => home.value.seo?.description.trim() || metaDescription(tagline.value))

useSeoMeta({
  title: seoTitle,
  description: seoDescription,
  ...socialMeta({
    title: seoTitle.value,
    description: seoDescription.value,
    url: `${BASE}/`,
    image: absoluteUrl(home.value.seo?.image || '/img/share/home.jpg'),
    type: 'profile',
  }),
})

useHead({
  bodyAttrs: { class: 'home' },
  link: [
    { rel: 'canonical', href: `${BASE}/` },
  ],
  script: [
    {
      type: 'application/ld+json',
      innerHTML: computed(() =>
        JSON.stringify(
          personSchema({
            info: { ...info.value, firstName: firstName.value, lastName: lastName.value },
            skills: skillsFetch.data.value ?? [],
            experience: experienceFetch.data.value ?? [],
            image: ogImage.value,
          }),
        ),
      ),
    },
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify(webSiteSchema()),
    },
  ],
})

</script>
