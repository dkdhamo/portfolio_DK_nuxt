<template>
  <article class="site-width study">
    <NuxtLink class="cs-back" :to="workLink">← {{ filter || 'All' }} work</NuxtLink>
    <header>
      <strong>{{ study.context }}</strong>
      <h1>{{ project.title }}</h1>
      <p>{{ project.summary }}</p>
      <nav class="study-jumps" aria-label="In this case study">
        <a v-if="flow && blocks('study').includes('diagram')" href="#diagram">3D walkthrough</a>
        <a v-if="project.problem && hasStory('challenge')" href="#challenge">Challenge</a>
        <a v-if="project.approach && hasStory('approach')" href="#approach">Approach</a>
        <a v-if="project.outcome && hasStory('outcome')" href="#outcome">{{ study.context === 'Learning exercise' ? 'Lessons' : 'Outcome' }}</a>
      </nav>
    </header>
    <SiteBlocks group="study">
      <template #diagram>
        <ArchitectureView id="diagram" tabindex="-1" v-if="flow" :flow="flow" />
      </template>
      <template #story>
        <div class="columns">
          <div>
            <SiteBlocks group="story">
              <template #challenge>
                <section id="challenge" tabindex="-1" v-if="project.problem">
                  <h2>{{ copy.challenge }}</h2>
                  <p>{{ project.problem }}</p>
                </section>
              </template>
              <template #approach>
                <section id="approach" tabindex="-1" v-if="project.approach">
                  <h2>{{ copy.approach }}</h2>
                  <p>{{ project.approach }}</p>
                </section>
              </template>
              <template #outcome>
                <section id="outcome" tabindex="-1" v-if="project.outcome" class="outcome">
                  <h2>{{ study.context === 'Learning exercise' ? copy.lessons : copy.outcome }}</h2>
                  <p>{{ project.outcome }}</p>
                </section>
              </template>
              <template #example>
                <section v-if="slug === 'azure-devops-mcp-server'">
                  <h2>Example build lookup</h2>
                  <p>“Did the build pass?” The assistant requests the build status through my MCP server. A completed run can still have failed tests. The assistant needs both the run status and the result to explain what finished and what passed. Choose a sample response below.</p>
                  <details class="lookup" v-for="(sample, i) in buildExamples" :key="i" name="build-state">
                    <summary>{{ sample.state }}</summary>
                    <p>{{ sample.answer }}</p>
                  </details>
                  <small>Illustrative responses using fictional builds.</small>
                </section>
                <section v-else-if="slug === 'rag-knowledge-assistant' && blocks('homepage').includes('ai') && blocks('ai').includes('retrieval')">
                  <h2>How a passage becomes an answer</h2>
                  <p>In the <NuxtLink to="/#retrieval">interactive retrieval example</NuxtLink>, compare the selected passage with the answer it supports. Try an unrelated question next. With no matching words, the demo withholds an answer. My academic project used embeddings to retrieve related text.</p>
                </section>
              </template>
            </SiteBlocks>

          </div>
          <aside aria-label="Project details">
            <StudyFlow v-if="study.steps && !flow" :steps="study.steps" />
            <dl>
              <template v-if="project.tools"><dt>Tools</dt><dd>{{ project.tools }}</dd></template>
              <template v-if="project.year"><dt>Year</dt><dd>{{ project.year }}</dd></template>
            </dl>
            <a v-if="isLiveLink && project.previewUrl" :href="project.previewUrl" target="_blank" rel="noopener" :data-track="'live_demo:' + slug">View live ↗</a>
            <a v-if="project.repoUrl && /^https?:\/\//.test(project.repoUrl)" :href="project.repoUrl" target="_blank" rel="noopener" :data-track="'repo:' + slug">Source code ↗</a>
          </aside>
        </div>
      </template>
      <template #gallery>
        <div v-if="gallery.length" class="gallery">
          <AppProjectImage v-for="(img, i) in gallery" :key="img" :src="img"
            :alt="project.title + ' screenshot ' + (i + 1)" :width="1000" :height="620" />
        </div>
      </template>
      <template #next>
        <footer v-if="nextProject">
          <NuxtLink :to="workLink">← {{ filter || 'All' }} work</NuxtLink>
          <NuxtLink class="cs-next__link" :to="'/portfolio/' + nextProject.slug">Next · {{ nextProject.title }}&nbsp;→</NuxtLink>
        </footer>
      </template>
    </SiteBlocks>

  </article>
</template>

<script setup lang="ts">
const {copy,blocks} = useSiteLayout()
const hasStory = (key:string) => blocks('study').includes('story') && blocks('story').includes(key)
import { defaults } from '#shared/home'

import { walkthrough } from '#shared/architecture'
import { studyInfo } from '~/utils/studyInfo'

const BASE = SITE_URL
definePageMeta({ key: route => route.path })
const route = useRoute()
const slug = computed(() => String(route.params.slug))

const [{ data, error }, content] = await Promise.all([
  useFetch(() => `/api/projects/${slug.value}`),
  useNuxtData<import('#shared/home').Homepage>('published-home'),
])
const buildExamples = computed(() => content?.data.value?.builds ?? defaults.builds)

if (error.value || !data.value) {
  const status = error.value?.statusCode ?? error.value?.status
  const statusCode = status === 404 ? 404 : status && status >= 500 && status <= 599 ? status : 503
  throw createError({
    statusCode,
    statusMessage: statusCode === 404 ? 'Project not found' : 'Project temporarily unavailable',
    fatal: true,
  })
}

const project = computed(() => data.value!)
const flow = computed(() => walkthrough(slug.value, project.value?.presentation))
const study = computed(() => studyInfo(project.value.slug, project.value.projectType))
const filter = computed(() => route.query.type === study.value.category ? study.value.category : '')
const workLink = computed(() => ({ path: '/portfolio', query: filter.value ? { type: filter.value } : {} }))

// Only treat previewUrl as a live demo when it points at a site, not an image file.
const isLiveLink = computed(() => {
  const url: string = project.value?.previewUrl || ''
  return /^https?:\/\//.test(url) && !/\.(png|jpe?g|gif|webp|avif|svg)(\?|$)/i.test(url)
})

const gallery = computed((): string[] => {
  try {
    const parsed = JSON.parse(project.value?.images ?? '[]')
    return Array.isArray(parsed) ? parsed.filter((url): url is string => typeof url === 'string' && /^(?:https?:\/\/|\/(?!\/))/.test(url)) : []
  } catch {
    return []
  }
})

// "Next" link, so a reader who finishes one case study has somewhere to go.
// The API computes this alongside the project row, so it doesn't cost a
// second round trip fetching every other project's full case-study body.
const nextProject = computed(() => project.value?.next ?? null)

const ogImage = computed(() => {
  const img = project.value?.presentation?.image || (!study.value.steps && project.value?.thumbnailUrl) || '/img/dk-share.png'
  return img.startsWith('http') ? img : new URL(img, BASE).href
})

// Title reads "<Project> — <Type> Case Study by Dhamodhara Kannan (DK)":
// the project name is what someone searches, the rest carries the name and
// the category without repeating boilerplate across every case study.
const seoTitle = computed(
  () => project.value.presentation?.title.trim() || `${project.value.title} — ${project.value.projectType} Case Study by Dhamodhara Kannan (DK)`,
)

const seoDescription = computed(() =>
  project.value.presentation?.description.trim() || metaDescription(
    project.value.summary ||
      [project.value.title, project.value.outcome].filter(Boolean).join(' — ') ||
      `${project.value.title}, a project by Dhamodhara Kannan (DK), full-stack engineer.`,
  ),
)

useSeoMeta({
  title: seoTitle,
  description: seoDescription,
  ...socialMeta({
    title: seoTitle.value,
    description: seoDescription.value,
    url: `${BASE}/portfolio/${slug.value}`,
    image: ogImage.value,
    type: 'article',
  }),
  ...(project.value.presentation?.image ? { ogImageAlt: project.value.presentation.alt, twitterImageAlt: project.value.presentation.alt } : {}),
})

useHead({
  bodyAttrs: { class: 'portfolio' },
  link: [{ rel: 'canonical', href: computed(() => `${BASE}/portfolio/${slug.value}`) }],
  script: [
    {
      type: 'application/ld+json',
      innerHTML: computed(() =>
        JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'CreativeWork',
          '@id': `${BASE}/portfolio/${slug.value}#work`,
          name: project.value.title,
          headline: project.value.title,
          description: seoDescription.value,
          url: `${BASE}/portfolio/${slug.value}`,
          image: ogImage.value,
          inLanguage: 'en',
          isPartOf: { '@id': `${SITE_URL}/#website` },
          // Both author and creator point at the same Person node so every
          // case study reinforces the one entity rather than creating new ones.
          author: { '@id': `${SITE_URL}/#person` },
          creator: { '@id': `${SITE_URL}/#person` },
          ...(project.value.year ? { dateCreated: String(project.value.year) } : {}),
          ...(project.value.tools
            ? { keywords: String(project.value.tools).split(',').map((t: string) => t.trim()).filter(Boolean) }
            : {}),
          ...(project.value.projectType ? { genre: project.value.projectType } : {}),
        }),
      ),
    },
    {
      type: 'application/ld+json',
      innerHTML: computed(() =>
        JSON.stringify(
          breadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Work', path: '/portfolio' },
            { name: project.value.title, path: `/portfolio/${slug.value}` },
          ]),
        ),
      ),
    },
  ],
})
</script>

<style scoped>
.lookup { border-bottom: 1px solid var(--rule); }
.lookup summary { cursor: pointer; color: var(--brand); padding-block: 12px; }
.lookup p { padding-bottom: 12px; }
.lookup + small { display: block; margin-top: 12px; }
.study { padding-block: 32px 60px; overflow-wrap: anywhere; }
.cs-back, aside a { display: inline-flex; align-items: center; min-height: 44px; color: var(--brand); font-size: .98rem; text-transform: none; letter-spacing: 0; }
header { padding-bottom: 24px; border-bottom: 1px solid var(--rule); }
strong, dt { color: var(--brand); font-weight: 600; }
h1 { font-size: clamp(1.9rem, 3.8vw, 2.65rem); font-weight: 600; letter-spacing: -.045em; margin: 10px 0 16px; }
p, dd { font: 1rem/1.7 'Open Sans', sans-serif; color: #dfdedc; max-width: 68ch; }
header p { font-size: 1.18rem; }
.columns { display: grid; grid-template-columns: 1.6fr minmax(340px, 1fr); gap: 6%; padding-block: 40px; align-items: start; }
section + section { margin-top: 32px; }
h2 { font-size: 1.45rem; font-weight: 600; letter-spacing: -.025em; }
.outcome { border-left: 3px solid var(--brand); padding-left: 20px; }
aside { background: #15201f; border-radius: 14px; overflow: hidden; border: 1px solid var(--rule); }
dl { padding: 24px; margin: 0; }
dd { margin: 6px 0 16px; }
dd:last-child { margin: 6px 0 0; }
aside a { margin: 0 24px 16px; }
.gallery, footer { display: flex; gap: 20px; flex-wrap: wrap; margin-top: 24px; }
.gallery img { width: calc(50% - 10px); height: auto; object-fit: contain; }
footer { border-top: 1px solid var(--rule); padding-top: 30px; align-items: center; justify-content: space-between; }
section a, footer a { color: var(--brand); }
section p a { text-decoration: underline; text-underline-offset: .2em; }
@media(max-width: 850px) {
  .columns { grid-template-columns: 100%; gap: 24px; }
  .gallery img { width: 100%; }
}
.study-jumps { display:flex; flex-wrap:wrap; gap:4px 18px; margin-top:14px; }
.study-jumps a { display:inline-flex; align-items:center; min-height:44px; font-size:.94rem; color:#a6e2d2; border-bottom:1px solid #45655d; }
.study-jumps a:is(:hover,:focus-visible) { color:var(--brand); border-color:currentColor; }
.study section[id] { scroll-margin-top:24px; }
.study section[id]:focus-visible { outline:2px solid #8edfcc; outline-offset:5px; }
@media(prefers-reduced-motion:no-preference){
  .study-jumps a { transition:border-color .2s, color .2s, translate .24s var(--motion); }
  .study-jumps a:hover { translate:0 -2px; }
  .study section:target h2 { animation: target-title 1.4s ease; }
  @keyframes target-title { 40% { color:var(--brand); } }
}
</style>
