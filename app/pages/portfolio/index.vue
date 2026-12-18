<template>
  <section class="site-width work">
    <h1>Selected <span>work</span></h1>
    <div v-if="error" role="alert">
      <p>Projects are temporarily unavailable.</p>
      <button type="button" :disabled="status === 'pending'" @click="refresh()">Try again</button>
    </div>
    <p v-else-if="!projectList.length">No projects are available yet.</p>
    <template v-else>
      <nav aria-label="Filter projects">
        <NuxtLink prefetch-on="interaction" v-for="category in categories" :key="category"
          :to="{ path: '/portfolio', query: category === 'All' ? {} : { type: category } }"
          :aria-current="active === category ? 'true' : undefined" :class="{ chosen: active === category }">
          {{ category }}
        </NuxtLink>
      </nav>
      <p class="sr-only" role="status">{{ filtered.length }} projects in {{ active }}</p>
      <ul>
        <li v-for="(item, index) in filtered" :key="item.id">
          <NuxtLink prefetch-on="interaction" class="pf-card" :to="'/portfolio/' + item.slug" :data-track="'case_study:' + item.slug">
            <div v-if="item.steps || item.thumbnailUrl" class="study-cover" aria-hidden="true">
              <StudyFlow v-if="item.steps" :steps="item.steps" />
              <AppProjectImage v-else-if="item.thumbnailUrl" :src="item.thumbnailUrl" alt="" :width="720" :height="360" :loading="index < 2 ? 'eager' : 'lazy'" />
            </div>
            <div class="copy">
              <small>{{ item.context }}</small>
              <h2>{{ item.title }}</h2>
              <p v-if="item.summary">{{ item.summary }}</p>
              <span class="read">Read case study →</span>
            </div>
          </NuxtLink>
        </li>
      </ul>
    </template>
  </section>
</template>

<script setup lang="ts">
import { studyInfo } from '~/utils/studyInfo'

const BASE = SITE_URL
const route = useRoute()
const { data, error, refresh, status } = await useFetch('/api/projects')
if (import.meta.server && error.value) setResponseStatus(503)
const projectList = computed(() => (data.value ?? []).map(p => ({ ...p, ...studyInfo(p.slug, p.projectType) })))
const categories = computed(() => [...new Set(['All', ...projectList.value.map(p => p.category)])])
const active = computed(() => categories.value.find(c => c === route.query.type) ?? 'All')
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
    image: absoluteUrl('/img/blog/edited_pp.jpg'),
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
.work { padding-block: 44px 80px; overflow-wrap: anywhere; }
h1 { font-size: clamp(2rem, 4vw, 3.5rem); font-weight: 800; letter-spacing: -.045em; }
span, small { color: var(--brand); }
nav { display: flex; flex-wrap: wrap; gap: 10px; margin: 26px 0 32px; }
nav a, button { border: 1px solid #666; border-radius: 30px; padding: 10px 20px; font-size: .95rem; color: inherit; }
nav a:hover { border-color: var(--brand); }
nav .chosen, button { color: #101010; background: var(--brand); border-color: var(--brand); }
ul { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 28px; list-style: none; padding: 0; }
.pf-card { border-color: #393939; border-radius: 16px; background: #191919; color: var(--paper); }
.pf-card:is(:hover,:focus-visible) { border-color: var(--brand); }
.study-cover { height: clamp(188px, 16vw, 250px); border-bottom: 1px solid #393939; }
.study-cover img { width: 100%; height: 100%; object-fit: cover; object-position: top; }
.copy { padding: clamp(20px, 2.1vw, 32px); display: flex; flex-direction: column; flex: 1; }
small { font-weight: 600; font-size: .88rem; }
h2 { font-size: clamp(1.25rem, 2vw, 1.7rem); letter-spacing: -.03em; font-weight: 600; margin: 10px 0; }
p { font: 1.04rem/1.6 'Open Sans', sans-serif; color: #d4d3d0; }
.read { margin-top: auto; padding-top: 8px; font-weight: 600; }
@media(max-width: 760px) { ul { grid-template-columns: minmax(0,1fr); } nav a { padding-inline: 14px; } }
</style>
