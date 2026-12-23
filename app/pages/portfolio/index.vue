<template>
  <section class="site-width work">
    <h1>Selected <span>work</span></h1>
    <div v-if="error" role="alert">
      <p>Projects are temporarily unavailable.</p>
      <button type="button" :disabled="status === 'pending'" @click="refresh()">Try again</button>
    </div>
    <p v-else-if="!projectList.length">No projects are available yet.</p>
    <template v-else>
      <SiteBlocks group="portfolio">
        <template #intro>
          <p class="lede">{{ copy.portfolioIntro }}</p>
        </template>
        <template #filters>
          <nav aria-label="Filter projects">
            <NuxtLink prefetch-on="interaction" v-for="category in categories" :key="category"
              :to="{ path: '/portfolio', query: category === 'All' ? {} : { type: category } }"
              :aria-current="active === category ? 'true' : undefined" :class="{ chosen: active === category }">
              {{ category }}
            </NuxtLink>
          </nav>
        </template>
        <template #projects>
          <p class="sr-only" role="status">{{ filtered.length }} projects in {{ active }}</p>
          <ul :key="active" class="collection">
            <li v-for="(item, index) in filtered" :key="item.id">
              <NuxtLink prefetch-on="interaction" class="pf-card" :to="{ path: '/portfolio/' + item.slug, query: active === 'All' ? {} : { type: active } }" :data-track="'case_study:' + item.slug">
                <SiteBlocks group="card">
                  <template #artwork>
                    <div v-if="item.steps || item.thumbnailUrl" class="study-cover" aria-hidden="true">
                      <ProjectModelCover v-if="item.steps && item.flow" :flow="item.flow" :steps="item.steps" />
                      <StudyFlow v-else-if="item.steps" :steps="item.steps" />
                      <AppProjectImage v-else-if="item.thumbnailUrl" :src="item.thumbnailUrl" alt="" :width="720" :height="360" :loading="index < 2 ? 'eager' : 'lazy'" />
                    </div>
                  </template>
                  <template #description>
                    <div class="copy">
                      <small>{{ item.context }}</small>
                      <h2>{{ item.title }}</h2>
                      <SiteBlocks group="details">
                        <template #summary>
                          <p v-if="item.summary">{{ item.summary }}</p>
                        </template>
                        <template #path>
                          <ol v-if="item.flow" class="pathway" aria-label="System stages">
                            <li v-for="stage in item.flow.stages" :key="stage.label">{{ stage.label }}</li>
                          </ol>
                        </template>
                        <template #technology>
                          <div v-if="item.tools" class="stack-list">{{ item.tools }}</div>
                        </template>
                      </SiteBlocks>

                      <span class="read">{{ item.flow && blocks('study').includes('diagram') ? 'Explore in 3D' : 'Read case study' }} →</span>
                    </div>
                  </template>
                </SiteBlocks>

              </NuxtLink>
            </li>
          </ul>
        </template>
      </SiteBlocks>

    </template>
  </section>
</template>

<script setup lang="ts">
const {copy,blocks} = useSiteLayout()
import { walkthrough } from '#shared/architecture'
import { studyInfo } from '~/utils/studyInfo'

const BASE = SITE_URL
const route = useRoute()
const { data, error, refresh, status } = await useFetch('/api/projects')
if (import.meta.server && error.value) setResponseStatus(503)
const projectList = computed(() => (data.value ?? []).map(p => {
  const flow = walkthrough(p.slug, p.presentation)
  const info = studyInfo(p.slug, p.projectType)
  return { ...p, ...info, flow, steps: flow && (p.presentation?.flow || !p.thumbnailUrl) ? flow.stages.map(s => s.label) as [string, string, string] : info.steps }
}))
const categories = computed(() => [...new Set(['All', ...projectList.value.map(p => p.category)])])
const active = computed(() => blocks('portfolio').includes('filters') ? categories.value.find(c => c === route.query.type) ?? 'All' : 'All')
const filtered = computed(() => projectList.value.filter(p => active.value === 'All' || p.category === active.value))


const seoTitle = 'Projects & Case Studies — Dhamodhara Kannan (DK), Full Stack Engineer'
const seoDescription = metaDescription(
  'Explore developer tools, applied AI, backend engineering exercises and web projects by Dhamodhara Kannan (DK).',
)

useSeoMeta({
  title: seoTitle,
  description: seoDescription,
  ...socialMeta({
    title: seoTitle,
    description: seoDescription,
    url: `${BASE}/portfolio`,
    image: absoluteUrl('/img/dk-share.png'),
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
          name: seoTitle,
          description: seoDescription,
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
          { name: 'Work', path: '/portfolio' },
        ]),
      ),
    },
  ],
})

</script>

<style scoped>
.stack-list { color: #9acdc5; font-size: .92rem; line-height: 1.6; margin-bottom: 16px; overflow-wrap: anywhere; }
.work { padding-block: 44px 80px; overflow-wrap: anywhere; }
h1 { font-size: clamp(1.9rem, 3.8vw, 2.65rem); font-weight: 600; letter-spacing: -.045em; }
span, small { color: var(--brand); }
nav { display: flex; flex-wrap: wrap; gap: 10px; margin: 26px 0 32px; }
nav a, button { border: 1px solid #647471; border-radius: 22px; padding: 10px 16px; font-size: .95rem; color: inherit; }
nav a:hover { border-color: var(--brand); }
nav .chosen, button { color: #101010; background: var(--brand); border-color: var(--brand); }
ul { list-style: none; padding: 0; }
.work .pf-card {
  display: flex;
  flex-direction: row;
  align-items: center;
  color: var(--paper);
  border: 0;
  border-top: 1px solid var(--rule);
  border-radius: 0;
  background: transparent;
  padding: 22px 0;
  gap: 4%;
}
.work .pf-card:is(:hover,:focus-visible) h2 { color: var(--brand); }
.study-cover { border-radius: 14px; border:1px solid #384542; width: 38%; height: 176px; overflow: hidden; }
.study-cover img { width: 100%; height: 100%; object-fit: cover; object-position: top; }
.copy { padding: 0; display: flex; flex-direction: column; flex: 1; }
small { font-weight: 600; font-size: .88rem; }
h2 { font-size: 1.32rem; letter-spacing: -.03em; font-weight: 600; margin: 10px 0; }
p { font: 1rem/1.6 'DK Archivo', sans-serif; color: #d4d3d0; }
.read { margin-top: auto; padding-top: 8px; font-weight: 600; }
@media(max-width: 760px) { .work .pf-card { flex-direction: column; align-items: stretch; gap: 14px; }
  .study-cover { width: 100%; height: 150px; } nav a { padding-inline: 14px; } }
@media(prefers-reduced-motion:no-preference) {
  .copy { transition: translate .32s var(--motion); }
  .pf-card:is(:hover,:focus-visible) .copy { translate: 4px 0; }
  nav a { transition: background .22s, color .22s; }
}
.lede { max-width:60ch; margin:14px 0; color:#bbcfc8; }
@media(prefers-reduced-motion:no-preference) {
  @supports(animation-timeline:view()) {
    .study-cover { animation:develop linear both; animation-timeline:view(); animation-range:entry 0% entry 85%; }
    @keyframes develop { from { clip-path:inset(6% 4% round 16px); opacity:.82; } to { clip-path:inset(0 round 14px); opacity:1; } }
  }
}
.work .pathway { display:flex; flex-wrap:wrap; gap:6px 10px; padding:0; margin:0 0 14px; list-style:none; color:#d2e0dc; font: .82rem/1.6 monospace; }
.work .pathway li { margin:0; padding:0; border:0; }
.pathway li + li::before { content:'→'; color:var(--brand); margin-right:10px; display:inline-block; }
@media(prefers-reduced-motion:no-preference){
  .collection > li { animation: card-in .42s var(--motion) backwards; }
  .collection > li:nth-child(2) { animation-delay:55ms; }
  .collection > li:nth-child(3) { animation-delay:100ms; }
  @keyframes card-in { from { opacity:.6; translate:0 9px; } }
  .pathway li::before { transition:translate .24s var(--motion); }
  .pathway li:last-child::before { transition-delay:70ms; }
  .pf-card:is(:hover,:focus-visible) .pathway li::before { translate:3px 0; }
}
</style>
