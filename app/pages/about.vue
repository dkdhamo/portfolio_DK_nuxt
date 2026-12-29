<template>
  <div class="about-page">
    <SiteBlocks group="about">
      <template #profile>
        <section class="who">
          <div class="inner">
            <SiteBlocks group="profile">
              <template #bio>
                <div class="intro">
                  <div class="words">
                    <p v-if="info?.currentRole" class="role">{{ info.currentRole }}</p>
                    <h1 translate="no">{{ fullName }} <span>(DK)</span></h1>
                    <p class="bio">{{ info?.bio }}</p>
                    <p v-if="info?.focus && !info.bio?.includes(info.focus)">{{ info.focus }}</p>
                    <div class="moves">
                      <a class="main" :href="resumeUrl(info?.cvUrl)" target="_blank" rel="noopener">Resume <span aria-hidden="true">↗</span></a>
                      <NuxtLink to="/contact" data-track="cta_get_in_touch">{{ copy.contact }}</NuxtLink>
                    </div>
                    <ul class="links">
                      <li v-if="info?.city">{{ info.city }}</li>
                      <li v-if="info?.contactEmail || info?.email"><a :href="'mailto:' + (info.contactEmail || info.email)">{{ info.contactEmail || info.email }}</a></li>
                      <li v-if="info?.linkedinUrl || info?.githubUrl || links.length" class="profiles">
                        <a v-if="info?.linkedinUrl" :href="info.linkedinUrl" target="_blank" rel="noopener">LinkedIn&nbsp;<span aria-hidden="true">↗</span></a>
                        <a v-if="info?.githubUrl" :href="info.githubUrl" target="_blank" rel="noopener">GitHub&nbsp;<span aria-hidden="true">↗</span></a>
                        <a v-for="link in links" :key="link.url" :href="link.url" target="_blank" rel="noopener">{{ link.label }}&nbsp;<span aria-hidden="true">↗</span></a>
                      </li>
                    </ul>
                  </div>
                  <AppProjectImage class="portrait" :src="photo" :alt="fullName + ', ' + role.toLowerCase()" :width="440" :height="440" sizes="132px 600px:210px 900px:400px" loading="eager" fetchpriority="high" :quality="78" />
                </div>
              </template>
              <template #highlights>
                <div v-if="highlightList.length" class="impact">
                  <h2>{{ copy.highlights }}</h2>
                  <dl><div v-for="item in highlightList" :key="item.id"><dt>{{ item.value }}</dt><dd>{{ item.label }}</dd></div></dl>
                </div>
              </template>
            </SiteBlocks>
          </div>
        </section>
      </template>

      <template #skills>
        <section v-if="skillGroups.length" class="skills" aria-labelledby="skills-title">
          <div class="inner">
            <SceneView ref="scene" poster="scene-pile" high :make="scenes => scenes.pileScenery(layers, 'tests', pile)" tip="One tile per skill. Pick a layer, or drag to turn" @pick="choose" />
            <div>
              <h2 id="skills-title">{{ copy.skills }}</h2>
              <ul class="groups">
                <li v-for="(group, i) in skillGroups" :key="group.category" :class="{ on: active === i }">
                  <h3><button type="button" :aria-pressed="active === i" @click="choose(i)">{{ group.category }}</button></h3>
                  <p translate="no">{{ group.items.map(skill => skill.name).join(', ') }}</p>
                </li>
              </ul>
            </div>
          </div>
        </section>
      </template>

      <template #timeline>
        <div class="path">
          <SiteBlocks group="timeline">
            <template #work>
              <section v-if="workList.length">
                <h2>{{ copy.experience }}</h2>
                <ol>
                  <li v-for="entry in workList" :key="entry.id">
                    <time>{{ entry.year }}</time>
                    <div><h3>{{ entry.title }}</h3><p class="place" translate="no">{{ entry.company }}</p>
                      <p v-if="entry.lead">{{ entry.lead }}</p>
                      <ul v-if="entry.points.length" class="points"><li v-for="point in entry.points" :key="point">{{ point }}</li></ul></div>
                  </li>
                </ol>
              </section>
            </template>
            <template #education>
              <section v-if="eduList.length">
                <h2>Education{{ eduList.some(entry => entry.type === 'certification') ? ' and certifications' : '' }}</h2>
                <ol>
                  <li v-for="entry in eduList" :key="entry.id">
                    <time>{{ entry.year }}</time>
                    <div><h3>{{ entry.title }}</h3><p class="place" translate="no">{{ entry.company }}</p><p v-if="entry.description">{{ entry.description }}</p></div>
                  </li>
                </ol>
              </section>
            </template>
          </SiteBlocks>
        </div>
      </template>
    </SiteBlocks>
  </div>
</template>

<script setup lang="ts">
import { resumeUrl } from '#shared/resume'
import { homepageIntro } from '#shared/intro'
import { jobPoints } from '#shared/career'
import { defaultHome, type Homepage } from '#shared/home'

const { copy, links, seo, share } = useSiteLayout()
const BASE = SITE_URL
const published = useNuxtData<Homepage>('published-home')
provide(switch3DKey, use3D(() => (published.data.value ?? defaultHome()).world.enabled))
const [personalData, skillsFetch, experienceFetch] = await Promise.all([
  useFetch('/api/content/personal', piece('personal')),
  useFetch('/api/content/skills', piece('skills')),
  useFetch('/api/content/experience', piece('experience')),
])
needs('skills', 'experience')

const info = computed(() => personalData.data.value?.info)
const fullName = computed(() => [info.value?.firstName, info.value?.lastName].filter(Boolean).join(' ') || 'Dhamodhara Kannan')
const role = computed(() => homepageIntro(info.value).role)
const portrait = '/img/blog/edited_pp.jpg'
const photo = computed(() => info.value?.profileImageUrl || portrait)
const highlightList = computed(() => personalData.data.value?.highlights ?? [])
const skillsList = computed(() => skillsFetch.data.value ?? [])
const experienceList = computed(() => experienceFetch.data.value ?? [])
const workList = computed(() => experienceList.value.filter(entry => entry.type === 'work').map(entry => ({ ...entry, ...jobPoints(entry.description ?? '') })))
const eduList = computed(() => experienceList.value.filter(entry => ['education', 'certification'].includes(entry.type)))

// The order chosen in the admin applies to the groups and to the skills inside them.
const skillGroups = computed(() => {
  const groups: { category: string; items: { name: string }[] }[] = []
  for (const skill of skillsList.value) {
    const category = skill.category || 'Other', group = groups.find(item => item.category === category)
    if (group) group.items.push(skill)
    else groups.push({ category, items: [skill] })
  }
  return groups
})
const layers = computed(() => skillGroups.value.map(group => ({ label: group.category, count: group.items.length })))
const active = ref(0)
const pile = { active: 0 }
const scene = ref<{ wake: () => void }>()
function choose(index: number) {
  pile.active = active.value = index
  scene.value?.wake()
}

const ogImage = computed(() => absoluteUrl(photo.value))
const { seoTitle, seoDescription } = seo('about', `About Dhamodhara Kannan (DK), ${role.value}`, () => info.value?.bio ||
  `Dhamodhara Kannan (DK), ${role.value}${info.value?.city ? ` in ${info.value.city}` : ''}. Skills, experience and education.`)

useSeoMeta({
  title: seoTitle,
  description: seoDescription,
  ...socialMeta({
    title: seoTitle.value,
    description: seoDescription.value,
    url: `${BASE}/about`,
    // The card shows the portrait that comes with the site. Another portrait is shared as it is.
    image: share(photo.value === portrait ? '/img/share/about.jpg' : photo.value),
    type: 'profile',
  }),
})

useHead({
  bodyAttrs: { class: 'about' },
  link: [{ rel: 'canonical', href: `${BASE}/about` }],
  script: [
    // ProfilePage tells a search engine this page *is about a person* rather
    // than being an ordinary page that happens to mention one — the clearest
    // signal available for name queries.
    {
      type: 'application/ld+json',
      innerHTML: computed(() =>
        JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'ProfilePage',
          '@id': `${BASE}/about#profilepage`,
          url: `${BASE}/about`,
          name: seoTitle.value,
          description: seoDescription.value,
          inLanguage: 'en',
          isPartOf: { '@id': `${SITE_URL}/#website` },
          mainEntity: personSchema({
            info: info.value,
            skills: skillsList.value,
            experience: experienceList.value,
            image: ogImage.value,
          }),
        }),
      ),
    },
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify(
        breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'About', path: '/about' },
        ]),
      ),
    },
  ],
})
</script>

<style scoped>
.about-page, .about-page :deep(*) { box-sizing: border-box; }
.about-page { margin-top: -75px; overflow-wrap: anywhere; }
.inner { max-width: 1440px; margin: auto; padding-inline: var(--gutter); }
.who { background: var(--sky-background); padding: calc(75px + 48px) 0 clamp(40px, 5vw, 68px); }
.intro { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); gap: clamp(28px, 5vw, 84px); align-items: center; }
.portrait { width: min(100%, 400px); height: auto; aspect-ratio: 1; object-fit: cover; border-radius: 22px; justify-self: end; display: block; }
/* The second value of min() keeps the longest word whole when a visitor makes all text larger. */
h1 { font-size: min(clamp(2.2rem, 4.8vw, 4.2rem), 6.9vw); font-weight: 680; font-stretch: 122%; letter-spacing: -.022em; line-height: 1; margin: 0; text-wrap: balance; }
h1 span { color: #ffffffb8; }
h2 { font-size: min(clamp(1.6rem, 2.8vw, 2.4rem), 11vw); font-weight: 680; font-stretch: 118%; letter-spacing: -.02em; line-height: 1.1; margin: 0; }
h3 { font-size: min(1.25rem, 9vw); font-weight: 670; font-stretch: 110%; line-height: 1.2; margin: 0; }
p { font-size: 1.0625rem; line-height: 1.62; color: #e6e5dd; margin: 16px 0 0; max-width: 66ch; }
.role { margin: 0 0 12px; font-weight: 600; color: var(--paper); }
.bio { font-size: 1.1875rem; line-height: 1.55; margin-top: 22px; }
.moves { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 26px; }
.moves a { display: inline-flex; gap: 6px; align-items: center; min-height: 48px; padding: 0 18px; border-radius: 7px; border: 1.5px solid #ffffff73; color: var(--paper); font-weight: 650; text-decoration: none; }
.moves a:hover { border-color: var(--paper); background: #ffffff14; }
.moves .main { background: var(--brand); border-color: var(--brand); color: #1a0f07; }
.moves .main:hover { background: var(--brand-light); border-color: var(--brand-light); }
.links { list-style: none; display: flex; flex-wrap: wrap; gap: 0 22px; margin: 18px 0 0; padding: 0; }
.links li { display: flex; align-items: center; min-height: 44px; }
/* These stay together, so no single one ends up alone in a line. */
.links .profiles { flex-wrap: wrap; column-gap: 22px; }
.links a { display: inline-flex; align-items: center; min-height: 44px; color: var(--paper); font-weight: 600; text-decoration: underline; text-decoration-color: var(--brand); text-decoration-thickness: 2px; text-underline-offset: 6px; }
.links a:hover { color: var(--brand-soft); }
.impact { margin-top: clamp(36px, 5vw, 64px); }
.impact h2 { font-size: 1.375rem; }
dl { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 230px), 1fr)); gap: 26px clamp(20px, 3vw, 44px); margin: 20px 0 0; }
dt { font-size: clamp(1.5rem, 2.2vw, 1.95rem); font-weight: 690; font-stretch: 114%; letter-spacing: -.02em; line-height: 1.1; }
dd { margin: 8px 0 0; line-height: 1.5; color: #d5dee6; }

.skills { background: var(--sky-tests); padding-block: clamp(44px, 5vw, 76px); }
.skills .inner { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 20px clamp(28px, 4vw, 64px); align-items: center; }
.scene-view { aspect-ratio: 8 / 7; }
.groups { list-style: none; padding: 0; margin: 18px 0 0; }
.groups li { padding: 4px 16px 14px; border-radius: 12px; }
.groups .on { background: #ffffff1a; }
.groups button { width: 100%; min-height: 44px; padding: 0; border: 0; background: none; color: var(--paper); font: inherit; font-stretch: inherit; text-align: left; cursor: pointer; }
.groups button:hover { color: var(--brand-soft); }
.groups p { margin: 0; line-height: 1.5; }

.path { max-width: 1440px; margin: auto; padding: clamp(44px, 6vw, 84px) var(--gutter); }
.path section + section { margin-top: clamp(44px, 5vw, 72px); }
.path ol { list-style: none; padding: 0; margin: 12px 0 0; }
.path li { display: grid; grid-template-columns: minmax(150px, 1fr) minmax(0, 3.2fr); gap: 6px clamp(20px, 4vw, 60px); padding-block: 26px; border-bottom: 1px solid var(--rule); }
.path time { font-size: 1.0625rem; font-weight: 600; font-variant-numeric: tabular-nums; line-height: 1.4; }
.path .place { margin-top: 4px; font-weight: 600; color: var(--paper); }
.path .place + p { margin-top: 10px; }
.points { list-style: none; margin: 12px 0 0; padding: 0; display: grid; gap: 8px; max-width: 66ch; }
.path .points li { display: block; position: relative; padding: 0 0 0 20px; border: 0; font-size: 1.0625rem; line-height: 1.55; color: #e6e5dd; }
.points li::before { content: ''; position: absolute; left: 2px; top: .62em; width: 8px; height: 8px; border-radius: 3px; background: var(--brand); }
@media (scripting: none) { .groups .on { background: none; } }
@media (max-width: 599px) { h1 { font-size: min(2.2rem, 11.8vw); } }
@media (max-width: 899px) {
  .about-page { margin-top: -67px; }
  .who { padding-top: calc(67px + 26px); }
  .portrait { border-radius: 18px; }
  .skills .inner { grid-template-columns: minmax(0, 1fr); }
  .scene-view { margin-inline: calc(-.5 * var(--gutter)); }
  .path li { grid-template-columns: minmax(0, 1fr); padding-block: 22px; }
}
/* The photo stands above the words, but comes after them in the page. Its place is free from the start, so the words do not jump when it arrives. */
@media screen and (max-width: 599px) {
  .intro { grid-template-columns: minmax(0, 1fr); gap: 20px; }
  .intro::before { content: ''; aspect-ratio: 1; }
  .intro::before, .portrait { grid-area: 1 / 1; justify-self: start; width: 132px; }
  .words { grid-area: 2 / 1; }
}
/* Tablets held upright, and phones held sideways. */
@media (min-width: 600px) and (max-width: 899px) {
  .intro { grid-template-columns: minmax(0, 1fr) 210px; gap: 32px; align-items: start; }
  .portrait { width: 210px; }
  dl { grid-template-columns: 1fr 1fr; }
  .skills .scene-view { width: min(100%, 560px); margin-inline: auto; }
  /* Wide enough for two dates in one line. With much larger text the work itself keeps its room. */
  .path li { grid-template-columns: min(11.5rem, 34%) minmax(0, 1fr); }
}
/* On a phone held sideways the model stays in view beside its list. */
@media (min-width: 600px) and (max-width: 899px) and (max-height: 520px) {
  .skills .inner { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: start; }
  .skills .scene-view { position: sticky; top: 16px; width: 100%; margin: 0; }
}
@media (prefers-reduced-motion: no-preference) { .groups li { transition: background-color .2s; } .moves a { transition: background-color .15s, border-color .15s; } }
</style>
