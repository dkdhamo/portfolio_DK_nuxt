<template>
  <div class="journey" :class="{ live: journey.live.value }">
    <JourneyStage :stops="names" :content="content" :wanted="wanted" :force="force" @act="act" @failed="fail" />
    <JourneyTrace :stops="stops" :times="times" :on="wanted" :available="home.world.enabled && !failed" @toggle="toggle" />
    <template v-for="name in names" :key="name">
      <JourneyStop v-if="name === 'intro'" name="intro" first hint="Drag the letters to turn them. Click to send your request.">
        <SiteBlocks group="hero">
          <template #portrait><img v-if="photo" class="face" :src="photo" alt="" width="72" height="72" /></template>
          <template #introduction>
            <p class="role">{{ role }}</p>
            <h1 id="intro-title">{{ firstName }} {{ lastName }}</h1>
            <p class="lead">{{ tagline }}</p>
            <form class="request" @submit.prevent="launch">
              <label for="request">{{ copy.ask }}</label>
              <div><input id="request" v-model="question" type="text" maxlength="120" autocomplete="off" :placeholder="home.passages[0]?.question" />
                <button type="submit">{{ copy.launch }}</button></div>
            </form>
            <div class="moves">
              <SiteBlocks group="actions">
                <template #projects><NuxtLink prefetch-on="interaction" to="/portfolio" data-track="cta_explore_work">{{ copy.projects }}</NuxtLink></template>
                <template #contact><NuxtLink prefetch-on="interaction" to="/contact" data-track="cta_get_in_touch">{{ copy.contact }}</NuxtLink></template>
              </SiteBlocks>
              <a :href="resume" target="_blank" rel="noopener">Resume <span aria-hidden="true">↗</span></a>
            </div>
            <ul class="tools" aria-label="Main technologies"><li v-for="tool in home.technologies" :key="tool">{{ tool }}</li></ul>
          </template>
        </SiteBlocks>
      </JourneyStop>
      <JourneySearch v-else-if="name === 'search'" :stop="home.stops.search" />
      <JourneyWorkers v-else-if="name === 'workers'" :stop="home.stops.workers" />
      <JourneyTests v-else-if="name === 'tests'" :stop="home.stops.tests" />
      <JourneyAsk v-else-if="name === 'ai'" ref="asker" :stop="home.stops.ai" :home="home" :sent="sent" />
      <JourneyProjects v-else-if="name === 'projects'" :projects="projects" />
      <JourneyBackground v-else-if="name === 'background'" :entries="entries" :expertise="home.expertise" :resume="resume" />
      <JourneyReply v-else-if="name === 'connect'" :stops="stops" :times="times" :email="info?.contactEmail" :linkedin="info?.linkedinUrl" :github="info?.githubUrl" />
    </template>
  </div>
</template>

<script setup lang="ts">
import '~/assets/css/journey.css'
import { homepageIntro } from '#shared/intro'
import { resumeUrl } from '#shared/resume'
import { projectMeta } from '#shared/projectMeta'
import { defaultHome, type Homepage } from '#shared/home'
import type { Act } from '~/world/stations'
import { createJourney, journeyKey } from '~/composables/useJourney'

const { blocks, copy } = useSiteLayout()
const BASE = SITE_URL
const [{ data }, skillsFetch, experienceFetch, projectsFetch, homeFetch] = await Promise.all([
  useFetch('/api/content/personal'),
  useFetch('/api/content/skills'),
  useFetch('/api/content/experience'),
  useFetch('/api/projects'),
  useNuxtData<Homepage>('published-home'),
])
const home = computed<Homepage>(() => homeFetch.data.value ?? defaultHome())
const info = computed(() => data.value?.info)
const firstName = computed(() => info.value?.firstName?.trim() || 'Dhamodhara')
const lastName = computed(() => info.value?.lastName?.trim() || 'Kannan')
const fullName = computed(() => [firstName.value, lastName.value].join(' '))
const intro = computed(() => homepageIntro(info.value))
const role = computed(() => intro.value.role)
const tagline = computed(() => intro.value.tagline)
const resume = computed(() => resumeUrl(info.value?.cvUrl))
const entries = computed(() => experienceFetch.data.value ?? [])
const projects = computed(() => (projectsFetch.data.value ?? []).map(project => ({
  slug: project.slug, title: project.title, summary: project.summary, meta: projectMeta(project.slug, project.projectType),
})))
const image = useImage()
const photo = computed(() => {
  const src = info.value?.profileImageUrl || '/img/blog/edited_pp.jpg'
  return src.startsWith('/img/') ? image(src, { width: 144, height: 144, format: 'webp', quality: 76 }) : src
})

// ── The journey ──
const journey = createJourney(home.value.world)
provide(journeyKey, journey)
const labels = computed<Record<string, string>>(() => ({
  intro: 'Start', projects: copy.value.work, background: 'Background', connect: 'Contact',
  ...Object.fromEntries(Object.entries(home.value.stops).map(([key, stop]) => [key, stop.label])),
}))
const names = computed(() => blocks('homepage'))
const stops = computed(() => names.value.map(name => ({ name, label: labels.value[name]! })))
const content = computed(() => ({
  projects: projects.value.map(project => ({ title: project.title, model: project.meta.model })),
  roles: entries.value.map(entry => entry.type === 'education' ? 'Degree' : entry.company.split(/[,—–]/)[0]!.trim() || entry.title),
  idle: home.value.world.idleMotion,
}))

const question = ref('')
const sent = ref('')
function launch() {
  sent.value = question.value.trim() || home.value.passages[0]?.question || ''
  go(names.value[1])
}
function go(name?: string) {
  if (name) document.getElementById(name)?.scrollIntoView({ behavior: journey.reduced.value ? 'auto' : 'smooth' })
}
const asker = ref<{ useTool: (index: number) => void }[] | { useTool: (index: number) => void }>()
function act({ name, value = 0 }: Act) {
  if (name === 'launch') launch()
  if (name === 'race') journey.startRace()
  if (name === 'worker') journey.toggleWorker(value)
  if (name === 'fire' && !journey.wall.running) journey.fire()
  if (name === 'ask') (Array.isArray(asker.value) ? asker.value[0] : asker.value)?.useTool(value)
  if (name === 'reply') navigateTo('/contact')
  if (name === 'project') {
    if (journey.chosen.value === value) navigateTo('/portfolio/' + projects.value[value]?.slug)
    else journey.choose(value)
  }
}

// ── When to load 3D ──
const wanted = ref(false)
const force = ref(false)
const failed = ref(false)
function fail() {
  wanted.value = false
  // The visitor asked for 3D and it still does not work, so the switch goes away.
  if (force.value) failed.value = true
}
const preference = 'dk-3d'
function toggle() {
  cancelWait()
  force.value = wanted.value = !wanted.value
  try { localStorage.setItem(preference, wanted.value ? 'on' : 'off') } catch { /* storage may be blocked */ }
}
const times = reactive<Record<string, number>>({})
let timer: ReturnType<typeof setInterval> | undefined
let cancelWait = () => {}
onMounted(() => {
  timer = setInterval(() => {
    if (!document.hidden) times[journey.current.value] = (times[journey.current.value] ?? 0) + 500
  }, 500)
  let saved: string | null = null
  try { saved = localStorage.getItem(preference) } catch { /* storage may be blocked */ }
  const hints = navigator as Navigator & { connection?: { saveData?: boolean } }
  if (!home.value.world.enabled || saved === 'off') return
  force.value = saved === 'on'
  if (saved !== 'on' && (hints.connection?.saveData || (navigator.hardwareConcurrency || 4) <= 2)) return
  // The page is complete without 3D, so the engine waits for the first sign of interest or a quiet moment.
  const signals = ['pointermove', 'pointerdown', 'touchstart', 'wheel', 'keydown', 'scroll'] as const
  const begin = (event?: Event) => {
    // The 3D switch decides for itself.
    if (event?.target instanceof Element && event.target.closest('.trace button')) return
    cancelWait()
    wanted.value = true
  }
  const wait = setTimeout(() => begin(), 3500)
  for (const signal of signals) addEventListener(signal, begin, { passive: true })
  cancelWait = () => { clearTimeout(wait); for (const signal of signals) removeEventListener(signal, begin) }
})
onBeforeUnmount(() => { clearInterval(timer); cancelWait() })

const ogImage = computed(() => absoluteUrl(info.value?.profileImageUrl || '/img/blog/edited_pp.jpg'))
const seoTitle = computed(() => home.value.seo?.title.trim() || `${fullName.value} (DK) — ${role.value}`)
const seoDescription = computed(() => home.value.seo?.description.trim() || metaDescription(`${fullName.value} (DK) — ${role.value}. ${tagline.value}`))

useSeoMeta({
  title: seoTitle,
  description: seoDescription,
  ...socialMeta({
    title: seoTitle.value,
    description: seoDescription.value,
    url: `${BASE}/`,
    image: absoluteUrl(home.value.seo?.image || '/img/dk-share.png'),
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
            info: { ...info.value, title: role.value, firstName: firstName.value, lastName: lastName.value },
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
