<template>
  <article class="study" :style="{ '--sky': modelSky(study.model) }">
    <header>
      <div class="intro">
        <NuxtLink class="cs-back" :to="workLink"><span aria-hidden="true">←</span> {{ filter ? filter + ' projects' : copy.work }}</NuxtLink>
        <h1><WholeWords :text="project.title" /></h1>
        <p class="lead">{{ project.summary }}</p>
        <dl>
          <div><dt>Type</dt><dd>{{ workedOn(study.context, project.employer) }}</dd></div>
          <div v-if="project.year"><dt>Year</dt><dd>{{ project.year }}</dd></div>
          <div v-if="project.tools"><dt>Built with</dt><dd translate="no">{{ project.tools }}</dd></div>
        </dl>
        <div class="links">
          <a v-if="isLiveLink && project.previewUrl" class="main" :href="project.previewUrl" target="_blank" rel="noopener" :data-track="'live_demo:' + slug">View live <span aria-hidden="true">↗</span></a>
          <a v-if="project.repoUrl && /^https?:\/\//.test(project.repoUrl)" class="main" :href="project.repoUrl" target="_blank" rel="noopener" :data-track="'repo:' + slug">Source code <span aria-hidden="true">↗</span></a>
          <nav class="study-jumps" aria-label="In this case study">
            <a v-if="flow && blocks('study').includes('diagram')" href="#diagram">How it works</a>
            <a v-if="project.problem && hasStory('challenge')" href="#challenge">Challenge</a>
            <a v-if="project.approach && hasStory('approach')" href="#approach">Approach</a>
            <a v-if="project.outcome && hasStory('outcome')" href="#outcome">{{ study.context === 'Learning exercise' ? 'Lessons' : 'Outcome' }}</a>
          </nav>
        </div>
      </div>
      <ModelView class="hero-model" :model="study.model" eager />
    </header>
    <SiteBlocks group="study">
      <template #diagram>
        <ArchitectureView id="diagram" tabindex="-1" v-if="flow" :flow="flow" :model="study.model" />
      </template>
      <template #story>
        <div class="story">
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
                <section v-if="origin === 'azure-devops-mcp-server'">
                  <h2>Example build lookup</h2>
                  <p>“Did the build pass?” The assistant requests the build status through the MCP server. A completed run can still have failed tests. The assistant needs both the run status and the result to explain what finished and what passed. Choose a sample response below.</p>
                  <details class="lookup" v-for="(sample, i) in buildExamples" :key="i" name="build-state">
                    <summary>{{ sample.state }}</summary>
                    <p>{{ sample.answer }}</p>
                  </details>
                  <small>Illustrative responses using fictional builds.</small>
                </section>
                <section v-else-if="origin === 'rag-knowledge-assistant'">
                  <h2>How a passage becomes an answer</h2>
                  <p>Search the sample guide. With no matching words it withholds an answer. My project used embeddings to retrieve related text, so the wording did not have to match.</p>
                  <RetrievalLab :passages="passages" />
                </section>
              </template>
            </SiteBlocks>

        </div>
      </template>
      <template #gallery>
        <div v-if="gallery.length" class="gallery">
          <!-- Browsers keep a picture for a year. When a file in public/img changes under its old name, another quality gives it a new address. -->
          <AppProjectImage v-for="(img, i) in gallery" :key="img" :src="img" :quality="82"
            :alt="project.title + ' screenshot ' + (i + 1)" :width="1280" :sizes="gallery.length > 1 ? 'xs:100vw lg:48vw xxl:640px' : 'xs:100vw xxl:1280px'" />
        </div>
      </template>
      <template #next>
        <footer v-if="nextProject" :style="{ '--sky': modelSky(nextProject.model) }">
          <NuxtLink class="cs-next__link" :to="'/portfolio/' + nextProject.slug">
            <ModelView :model="nextProject.model" />
            <span>Next project <i aria-hidden="true">→</i><b><WholeWords :text="nextProject.title" /></b></span>
          </NuxtLink>
        </footer>
      </template>
    </SiteBlocks>

  </article>
</template>

<script setup lang="ts">
const { copy, blocks, share } = useSiteLayout()
const hasStory = (key:string) => blocks('study').includes('story') && blocks('story').includes(key)
import { defaultHome } from '#shared/home'

import { walkthrough } from '#shared/architecture'
import { workedOn } from '#shared/career'
import { originOf, projectMeta } from '#shared/projectMeta'

const BASE = SITE_URL
definePageMeta({ key: route => route.path })
const route = useRoute()
const slug = computed(() => String(route.params.slug))

const [{ data, error }, content] = await Promise.all([
  useFetch(() => `/api/projects/${slug.value}`, piece('project-' + slug.value)),
  useNuxtData<import('#shared/home').Homepage>('published-home'),
])
const buildExamples = computed(() => content?.data.value?.builds ?? defaultHome().builds)
const passages = computed(() => content?.data.value?.passages ?? defaultHome().passages)
provide(switch3DKey, use3D(() => content?.data.value?.world.enabled ?? true))

if (!data.value) {
  const status = error.value?.statusCode ?? error.value?.status
  const statusCode = status === 404 ? 404 : status && status >= 500 && status <= 599 ? status : 503
  throw createError({
    statusCode,
    statusMessage: statusCode === 404 ? 'Project not found' : 'Project temporarily unavailable',
    fatal: true,
  })
}
needs()

// A project with a new web address name answers under its old one too.
if (data.value.slug !== slug.value) await navigateTo({ path: '/portfolio/' + data.value.slug, hash: route.hash }, { redirectCode: 301, replace: true })

const project = computed(() => data.value!)
const origin = computed(() => originOf(project.value.slug, project.value.presentation))
const flow = computed(() => walkthrough(project.value.slug, project.value.presentation))
const study = computed(() => projectMeta(project.value.slug, project.value.projectType, project.value.presentation))
const cameFrom = useWorkFilter()
const filter = computed(() => cameFrom.value === study.value.category ? study.value.category : '')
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
  const img = project.value?.presentation?.image || project.value?.thumbnailUrl
  return img ? new URL(img, BASE).href : share('/img/share/home.jpg')
})

// Search results show about 60 characters, and the name should be among them.
const seoTitle = computed(() => {
  const { title, presentation } = project.value, full = pageTitle(title + ' case study')
  return presentation?.title.trim() || (full.length <= 60 ? full : pageTitle(title))
})

const created = computed(() => String(project.value.year ?? '').match(/\b(?:19|20)\d{2}\b/g)?.at(-1))
const seoDescription = computed(() =>
  project.value.presentation?.description.trim() || metaDescription(
    project.value.summary ||
      [project.value.title, project.value.outcome].filter(Boolean).join(' — ') ||
      `${project.value.title}, a project by Dhamodhara Kannan (DK).`,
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
    alt: `3D model for the ${project.value.title} case study`,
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
          // Search engines read one year. A project that ran from 2024 to 2025 was finished in 2025.
          ...(created.value ? { dateCreated: created.value } : {}),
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
            { name: copy.value.work, path: '/portfolio' },
            { name: project.value.title, path: `/portfolio/${slug.value}` },
          ]),
        ),
      ),
    },
  ],
})
</script>

<style scoped>
.study, .study :deep(*) { box-sizing: border-box; }
.study { overflow-wrap: anywhere; margin-top: -75px; }
header { background: var(--sky); padding: calc(75px + 36px) max(var(--gutter), (100% - 1440px) / 2 + var(--gutter)) 44px; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 20px clamp(24px, 4vw, 60px); align-items: center; }
.hero-model { width: 100%; aspect-ratio: 8 / 6.6; }
.cs-back { display: inline-flex; gap: 8px; align-items: center; min-height: 44px; color: var(--paper); font-weight: 600; font-size: 1rem; text-decoration: none; text-transform: none; letter-spacing: 0; }
.cs-back:hover { color: var(--brand-soft); }
/* The second value of min() keeps the longest word whole when a visitor makes all text larger. */
h1 { font-size: min(clamp(2rem, 4.2vw, 3.7rem), 7vw); font-weight: 680; font-stretch: 120%; letter-spacing: -.022em; line-height: 1.02; margin: 12px 0 0; text-wrap: balance; }
p, dd { font-size: 1.0625rem; line-height: 1.65; color: #e6e5dd; }
.lead { font-size: 1.1875rem; line-height: 1.55; max-width: 52ch; margin: 20px 0 0; }
dl { margin: 24px 0 0; display: grid; gap: 8px; }
dl div { display: grid; grid-template-columns: 92px 1fr; gap: 12px; }
dt { font-weight: 600; font-size: 1rem; line-height: 1.65; }
dd { margin: 0; font-size: 1rem; }
.links { display: flex; flex-wrap: wrap; gap: 8px 22px; align-items: center; margin-top: 24px; }
.main { display: inline-flex; gap: 6px; align-items: center; min-height: 48px; padding: 0 18px; border-radius: 7px; background: var(--brand); color: #1a0f07; font-weight: 650; text-decoration: none; }
.main:hover { background: var(--brand-light); }
.study-jumps { display: flex; flex-wrap: wrap; gap: 4px 20px; }
.study-jumps a { display: inline-flex; align-items: center; min-height: 44px; color: var(--paper); font-weight: 600; text-decoration: underline; text-decoration-color: var(--brand); text-decoration-thickness: 2px; text-underline-offset: 6px; }
.study-jumps a:hover { color: var(--brand-soft); }
.story { max-width: 1440px; margin: auto; padding: clamp(44px, 6vw, 84px) var(--gutter); }
.story section + section { margin-top: 46px; }
h2 { font-size: min(clamp(1.5rem, 2.4vw, 2.1rem), 4.5vw); font-weight: 670; font-stretch: 116%; letter-spacing: -.018em; line-height: 1.15; margin: 0; }
.story section { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2.1fr); gap: 0 clamp(24px, 4vw, 60px); align-items: start; }
.story section > * { grid-column: 2; min-width: 0; }
.story section > h2 { grid-column: 1; grid-row: 1 / span 9; }
.story section > h2 + p { margin-top: 0; }
.story p { margin: 14px 0 0; max-width: 68ch; }
.story .outcome { background: var(--sky); border-radius: 14px; padding: clamp(22px, 3.4vw, 40px); }
.outcome p { font-size: 1.1875rem; line-height: 1.58; color: var(--paper); }
.lookup { border-bottom: 1px solid var(--rule); }
.lookup summary { cursor: pointer; font-weight: 600; padding-block: 14px; }
.lookup summary:hover { color: var(--brand-soft); }
.lookup p { margin: 0; padding-bottom: 14px; }
.lookup + small { display: block; margin-top: 12px; color: #c9ccc6; font-size: .875rem; }
.story section[id] { scroll-margin-top: 28px; }
.story section[id]:focus-visible { outline: 2px solid var(--brand); outline-offset: 8px; }
.gallery { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(420px, 100%), 1fr)); gap: 14px; padding: 0 var(--gutter) clamp(44px, 6vw, 84px); max-width: 1440px; margin: auto; }
/* The place is there before the picture, so nothing moves when it arrives. An upright picture then gets its own shape, up to the height of the window. */
.gallery img { width: 100%; height: auto; aspect-ratio: auto 80 / 37; max-height: 96vh; object-fit: contain; border-radius: 10px; display: block; }
footer { background: var(--sky); }
.cs-next__link { display: grid; grid-template-columns: minmax(min(380px, 42%), 1fr) minmax(0, 2.1fr); align-items: center; gap: 30px clamp(24px, 4vw, 60px); max-width: 1440px; margin: auto; padding: 26px var(--gutter); color: var(--paper); text-decoration: none; }
.cs-next__link .model-view { aspect-ratio: 8 / 6; }
.cs-next__link > span { font-size: 1.0625rem; }
.cs-next__link i { font-style: normal; }
.cs-next__link b { display: block; font-size: clamp(1.4rem, 3vw, 2.5rem); font-weight: 680; font-stretch: 118%; line-height: 1.1; letter-spacing: -.02em; margin-top: 6px; }
.cs-next__link:is(:hover, :focus-visible) b { color: var(--brand-soft); }
@media (max-width: 899px) {
  .study { margin-top: -67px; }
  header { padding-top: calc(67px + 14px); }
  .story section { grid-template-columns: minmax(0, 1fr); }
  .story section > *, .story section > h2 { grid-area: auto; }
  .story section > h2 + p { margin-top: 14px; }
}
/* Tablets held upright, and phones held sideways. */
@media (min-width: 600px) and (max-width: 899px) {
  header { grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); }
  .hero-model { aspect-ratio: 1; }
  h1 { font-size: min(2.3rem, 7vw); }
  h2 { font-size: min(1.5rem, 29px); }
  .story section { grid-template-columns: min(12.25rem, 36%) minmax(0, 1fr); }
  .story section > * { grid-column: 2; }
  .story section > h2 { grid-column: 1; grid-row: 1 / span 9; }
  .story section > h2 + p { margin-top: 0; }
  .cs-next__link { grid-template-columns: minmax(0, 380px) 1fr; gap: 30px; }
}
@media (min-width: 600px) and (max-width: 899px) and (max-height: 520px) { .hero-model { align-self: start; aspect-ratio: 8 / 6.6; } }
/* The model stands above the words, but comes after them in the page. Its place is free from the start, so the words do not jump when it arrives. */
@media screen and (max-width: 599px) {
  header { grid-template-columns: minmax(0, 1fr); }
  header::before { content: ''; }
  header::before, .hero-model { grid-area: 1 / 1; aspect-ratio: 8 / 6; }
  .intro { grid-area: 2 / 1; }
}
@media (max-width: 599px) { h1 { font-size: min(2rem, 11.5vw); } h2 { font-size: min(1.5rem, 10.5vw); } }
@media (max-width: 599px) { .study-jumps { column-gap: min(20px, 2.9vw); } }
@media (max-width: 600px) { .cs-next__link { grid-template-columns: minmax(0, 1fr); gap: 0; } dl div { grid-template-columns: 1fr; gap: 0; } }
@media (prefers-reduced-motion: no-preference) {
  .cs-next__link i { display: inline-block; transition: translate .25s var(--motion); }
  .cs-next__link:is(:hover, :focus-visible) i { translate: 8px; }
}
</style>
