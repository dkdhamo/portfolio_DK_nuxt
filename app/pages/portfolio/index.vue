<template>
  <section class="work">
    <header>
      <h1>{{ copy.work }}</h1>
      <SiteBlocks v-if="projectList.length" group="portfolio">
        <template #intro><p class="lede">{{ copy.portfolioIntro }}</p></template>
        <template #filters>
          <nav aria-label="Filter projects">
            <NuxtLink prefetch-on="interaction" v-for="category in categories" :key="category"
              :to="{ path: '/portfolio', query: category === 'All' ? {} : { type: category } }"
              :aria-current="active === category ? 'true' : undefined" @click.exact="picked = category">{{ category }}</NuxtLink>
          </nav>
        </template>
      </SiteBlocks>
      <div v-if="error" role="alert">
        <p>Projects are temporarily unavailable.</p>
        <button type="button" :disabled="status === 'pending'" @click="refresh()">Try again</button>
      </div>
      <p v-else-if="!projectList.length">No projects are available yet.</p>
    </header>
    <p class="sr-only" role="status">{{ filtered.length === 1 ? '1 project' : filtered.length + ' projects' }} in {{ active }}</p>
    <ul class="collection">
      <li v-for="(item, index) in filtered" :key="item.id" :class="{ lead: filtered.length === 1 }">
        <NuxtLink prefetch-on="interaction" class="pf-card" :style="{ '--sky': item.sky }" :to="'/portfolio/' + item.slug" :data-track="'case_study:' + item.slug">
          <SiteBlocks group="card">
            <template #artwork><ModelView class="art" :model="item.model" :eager="index < 3" /></template>
            <template #description>
              <div class="copy">
                <small>{{ workedOn(item.context, item.employer) }}<template v-if="item.year">, {{ item.year }}</template></small>
                <h2>{{ item.title }}</h2>
                <SiteBlocks group="details">
                  <template #summary><p v-if="item.summary">{{ item.summary }}</p></template>
                  <template #path><ol v-if="item.flow" class="pathway" aria-label="System stages"><li v-for="stage in item.flow.stages" :key="stage.label">{{ stage.label }}</li></ol></template>
                  <template #technology><p v-if="item.tools" class="stack-list" translate="no">{{ item.tools }}</p></template>
                </SiteBlocks>
                <span class="read">Read the case study <span aria-hidden="true">→</span></span>
              </div>
            </template>
          </SiteBlocks>
        </NuxtLink>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
const { copy, blocks, seo, share } = useSiteLayout()
import { walkthrough } from '#shared/architecture'
import { workedOn } from '#shared/career'
import { projectMeta } from '#shared/projectMeta'
import type { Homepage } from '#shared/home'

const BASE = SITE_URL
const { data: home } = useNuxtData<Homepage>('published-home')
provide(switch3DKey, use3D(() => home.value?.world.enabled ?? true))
const route = useRoute()
const { data, error, refresh, status } = await useFetch('/api/projects', { key: 'projects' })
if (import.meta.server && error.value) setResponseStatus(503)
const projectList = computed(() => (data.value ?? []).map(p => {
  const meta = projectMeta(p.slug, p.projectType, p.presentation)
  return { ...p, ...meta, sky: modelSky(meta.model), flow: walkthrough(p.slug, p.presentation) }
}))
const categories = computed(() => [...new Set(['All', ...projectList.value.map(p => p.category)])])
/** A click shows its projects at once. The address follows when the router is ready. */
const picked = ref<string>()
watch(() => route.query.type, () => { picked.value = undefined })
const active = computed(() => blocks('portfolio').includes('filters') ? categories.value.find(c => c === (picked.value ?? route.query.type)) ?? 'All' : 'All')
const filtered = computed(() => projectList.value.filter(p => active.value === 'All' || p.category === active.value))
/** Tells the case study where its way back leads. Its own address stays clean, so everyone shares the same one. */
const cameFrom = useWorkFilter()
watch(active, value => { cameFrom.value = value === 'All' ? '' : value }, { immediate: true })
onBeforeRouteLeave(to => { if (!to.path.startsWith('/portfolio/')) cameFrom.value = '' })

const { seoTitle, seoDescription } = seo('portfolio', pageTitle('Projects and case studies'),
  () => 'Case studies by Dhamodhara Kannan (DK): AI tools for engineers, search and event processing in .NET, and web platforms. Each one shows how it works.')

useSeoMeta({
  title: seoTitle,
  description: seoDescription,
  ...socialMeta({
    title: seoTitle.value,
    description: seoDescription.value,
    url: `${BASE}/portfolio`,
    image: share('/img/share/projects.jpg'),
  }),
})

useHead({
  bodyAttrs: { class: 'portfolio' },
  link: [{ rel: 'canonical', href: `${BASE}/portfolio` }],
  script: [
    {
      type: 'application/ld+json',
      innerHTML: computed(() =>
        JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          '@id': `${BASE}/portfolio#collection`,
          url: `${BASE}/portfolio`,
          name: seoTitle.value,
          description: seoDescription.value,
          inLanguage: 'en',
          isPartOf: { '@id': `${SITE_URL}/#website` },
          about: { '@id': `${SITE_URL}/#person` },
          mainEntity: {
            '@type': 'ItemList',
            numberOfItems: projectList.value.length,
            itemListElement: projectList.value.map((p, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              url: `${BASE}/portfolio/${p.slug}`,
              name: p.title,
            })),
          },
        }),
      ),
    },
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify(
        breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: copy.value.work, path: '/portfolio' },
        ]),
      ),
    },
  ],
})

</script>

<style scoped>
.work { padding: 44px var(--gutter) 88px; max-width: 1440px; margin: auto; overflow-wrap: anywhere; }
.work, .work :deep(*) { box-sizing: border-box; }
/* The second value of min() keeps the longest word whole when a visitor makes all text larger. */
h1 { font-size: min(clamp(2.2rem, 4.8vw, 4.2rem), 12vw); font-weight: 680; font-stretch: 122%; letter-spacing: -.022em; line-height: 1; margin: 0; }
.lede { max-width: 56ch; margin: 18px 0 0; font-size: 1.125rem; line-height: 1.55; color: #e3e2da; }
nav { display: flex; flex-wrap: wrap; gap: 4px; margin: 24px 0 0; padding: 4px; background: #ffffff14; border-radius: 11px; width: fit-content; }
nav a, button { display: inline-flex; align-items: center; min-height: 44px; border-radius: 8px; padding: 0 18px; font-size: 1rem; font-weight: 600; color: var(--paper); text-decoration: none; }
nav a:not([aria-current]):hover { background: #ffffff1a; }
nav [aria-current] { color: #14201e; background: var(--paper); }
button { background: var(--brand); border: 0; color: #1a0f07; cursor: pointer; }
.collection { list-style: none; padding: 0; margin: 34px 0 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(max(330px, 30%), 1fr)); gap: 14px; }
.lead { grid-column: 1 / -1; }
.pf-card { height: 100%; display: flex; flex-direction: column; background: var(--sky); color: var(--paper); border-radius: 16px; overflow: hidden; text-decoration: none; }
.art { width: 100%; aspect-ratio: 8 / 5.2; flex: none; }
.copy { padding: 4px clamp(20px, 2vw, 30px) 26px; display: flex; flex-direction: column; flex: 1; }
.lead .pf-card { flex-direction: row; align-items: center; }
.lead .art { width: 54%; aspect-ratio: 8 / 6; }
.lead .art:not(:first-child) { order: 0; }
.lead .copy { padding-block: 34px; }
small { font-size: .9375rem; color: #dcdcd4; }
h2 { font-size: min(clamp(1.3rem, 1.6vw, 1.5rem), 9vw); font-weight: 670; font-stretch: 116%; letter-spacing: -.018em; line-height: 1.14; margin: 8px 0 0; }
.lead h2 { font-size: min(clamp(1.6rem, 3vw, 2.6rem), 9vw); }
p { font-size: 1rem; line-height: 1.55; color: #ebe9e0; margin: 12px 0 0; }
.stack-list { font-size: .9375rem; color: #d4d5ce; }
.pathway { display: flex; flex-wrap: wrap; gap: 4px 0; padding: 0; margin: 14px 0 0; list-style: none; font-size: .9375rem; font-weight: 600; }
.pathway li + li::before { content: '→'; content: '→' / ''; margin-inline: 9px; font-weight: 400; }
.read { margin-top: auto; padding-top: 20px; font-weight: 650; }
.read { text-decoration: underline; text-decoration-color: var(--brand); text-decoration-thickness: 2px; text-underline-offset: 6px; }
.pf-card:is(:hover, :focus-visible) .read { color: var(--brand-soft); }
@media (max-width: 760px) {
  .work { padding-top: 30px; }
  .collection { grid-template-columns: minmax(0, 1fr); }
  .lead .pf-card { flex-direction: column; align-items: stretch; }
  .lead .art { width: 100%; aspect-ratio: 8 / 5; }
  .lead .copy { padding-block: 8px 28px; }
  nav a { padding-inline: clamp(8px, 10vw - 24px, 13px); }
}
/* Phones: shorter cards, so more projects are in reach. The case study has the rest. */
@media (max-width: 599px) {
  .collection { margin-top: 24px; }
  .art { aspect-ratio: 8 / 4.7; }
  .copy { padding-bottom: 20px; }
  .copy .pathway, .copy .stack-list { display: none; }
  .read { padding-top: 14px; }
}
@media (prefers-reduced-motion: no-preference) {
  .read span { display: inline-block; text-decoration: inherit; transition: translate .25s var(--motion); }
  .pf-card:is(:hover, :focus-visible) .read span { translate: 6px; }
}
</style>
