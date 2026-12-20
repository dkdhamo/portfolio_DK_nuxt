<template>
  <div class="landing site-width">
    <section class="intro" aria-labelledby="intro-name">
      <HomePortrait :src="info?.profileImageUrl" :name="fullName" />
      <div class="copy">
        <p class="role">{{ role }}</p>
        <h1 id="intro-name">{{ firstName }} <br />{{ lastName }} <span>(DK)</span></h1>
        <p class="tagline">{{ tagline }}</p>
        <ul class="tools" aria-label="Selected technologies">
          <li v-for="(tool, i) in home.technologies" :key="i">{{ tool }}</li>
          <li v-if="!home.hidden.includes('Applied AI')"><a href="#retrieval">Try 3D search ↓</a></li>
        </ul>
        <div class="actions">
          <NuxtLink prefetch-on="interaction" class="primary" to="/portfolio" data-track="cta_explore_work">
            Explore My Work
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M2 12h19m-8-8 8 8-8 8" />
            </svg>
          </NuxtLink>
          <NuxtLink prefetch-on="interaction" to="/contact" data-track="cta_get_in_touch">Get in Touch</NuxtLink>
        </div>
      </div>
    </section>

    <template v-for="section in visibleSections" :key="section">
      <HomeImpact v-if="section === 'Impact'" :outcomes="home.impact" />
      <HomeAppliedAI v-else-if="section === 'Applied AI'" :home="home" />
      <HomeBackground v-else :expertise="home.expertise" :entries="experienceFetch.data.value ?? []" />
    </template>

    <section class="connect" aria-label="More about DK">
      <NuxtLink prefetch-on="interaction" to="/about" data-track="cta_more_about_me">More about me <span aria-hidden="true">→</span></NuxtLink>
      <div>
        <a v-if="info?.linkedinUrl" :href="info.linkedinUrl" target="_blank" rel="noopener" data-track="social:linkedin">LinkedIn</a>
        <a v-if="info?.githubUrl" :href="info.githubUrl" target="_blank" rel="noopener" data-track="social:github">GitHub</a>
        <NuxtLink prefetch-on="interaction" to="/contact">Contact</NuxtLink>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { homepageIntro } from '#shared/intro'

import { defaults, type Homepage } from '#shared/home'
const BASE = SITE_URL
const [{ data }, skillsFetch, experienceFetch, homeFetch] = await Promise.all([
  useFetch('/api/content/personal'),
  useFetch('/api/content/skills'),
  useFetch('/api/content/experience'),
  useFetch('/api/content/home', { key: 'published-home' }),
])
const home = computed<Homepage>(() => homeFetch.data.value ?? defaults)
const visibleSections = computed(() => home.value.sections.filter(s => !home.value.hidden.includes(s)))
const info = computed(() => data.value?.info)
const firstName = computed(() => info.value?.firstName?.trim() || 'Dhamodhara')
const lastName = computed(() => info.value?.lastName?.trim() || 'Kannan')
const fullName = computed(() => [firstName.value, lastName.value].join(' '))
const intro = computed(() => homepageIntro(info.value))
const role = computed(() => intro.value.role)
const tagline = computed(() => intro.value.tagline)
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

<style>
body.home { margin: 0; }
.home *, .home *::after, .home *::before { box-sizing: border-box; }
.home a { text-decoration: none; }
.home button, .home input { font-family: inherit; margin:0; line-height:inherit; }
.home button:not(:disabled) { cursor:pointer; }
.home fieldset { margin:0; }
.home legend { margin-bottom:.5rem; }
.home h2, .home h3 { line-height:1.2; }
.home svg { vertical-align:middle; overflow:hidden; }
.home summary { cursor:pointer; }
.home .landing label { display:inline-block; }
</style>
<style scoped>
.intro {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 40%;
  align-items: center;
  gap: 4%;
  padding-block: clamp(14px, 2.5vw, 48px) clamp(18px, 2vw, 32px);
}
.copy { grid-area: 1 / 1; }
.role {
  color: var(--brand);
  font-weight: 600;
  letter-spacing: -.038em;
  font-size: 1rem;
  margin: 0 0 .48em;
}
h1 {
  color: var(--paper);
  font-size: clamp(2.3rem, 5vw, 3.5rem);
  font-weight: 600;
  letter-spacing: -.037em;
  line-height: 1.1;
  margin: 0;
  overflow-wrap: anywhere;
}
h1 span, .connect span { color: var(--brand); }
.tagline {
  font-size: 1.0625rem;
  line-height: 1.44;
  color: #e3e1de;
  margin: 1em 0;
  font-weight: 400;
  letter-spacing: -.017em;
  max-width: 49ch;
  text-wrap: pretty;
}
.tools { overflow-wrap: anywhere;
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  font: .84rem/1.6 ui-monospace, Consolas, monospace;
  color: #c1cfca;
  list-style: none;
  padding: 0;
  margin: 0 0 24px;
}
.tools a { text-decoration: underline; text-underline-offset: 4px; color: var(--brand); padding-block: 6px; }
.tools a:hover { text-decoration: underline; }
.actions, .connect, .connect div {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: clamp(12px, 1.5vw, 24px);
}
.actions a {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: inherit;
  font-weight: 600;
  font-size: .9375rem;
  min-height: 46px;
  gap: .6em;
  line-height: 1.3;
  padding: .65em 1em;
  border: 1.5px solid #a6a5a3;
  border-radius: 4px;
  transition: background .18s ease, border-color .18s ease;
  text-decoration: none;
}
.actions .primary {
  color: #101010;
  border-color: var(--brand);
  background: var(--brand);
}
.actions a:hover { border-color: var(--brand); }
.actions .primary:hover { background: #ff9d59; border-color: #ff9d59; }
.actions svg { transition: transform .18s ease; }
@media (prefers-reduced-motion: no-preference) {
  .actions .primary:is(:hover,:focus-visible) svg { transform: translateX(3px); }
}
.connect { justify-content: space-between; padding-block: clamp(32px, 4vw, 60px); }
.connect a { color: var(--paper); padding-block: 10px; font-size: 1rem; }
.connect > a { font-size: clamp(1.3rem, 2.3vw, 2rem); font-weight: 600; letter-spacing: -.04em; }
.connect a:hover { color: var(--brand); }
@media (min-width: 761px) and (max-width: 940px) {
  .intro { grid-template-columns: minmax(0,1fr) 37%; padding-block: 40px; }
  .actions a { padding-inline: .8em; }
}
@media (max-width: 760px) {
  .intro { grid-template-columns: 1fr; gap: 24px; padding-block: 10px 40px; }
  .copy { grid-area: auto; }
  h1 { font-size: clamp(2rem, 9.6vw, 2.65rem); }
  .role { font-size: .9375rem; }
  .tagline { font-size: 1rem; margin-bottom: 1.25em; }
  .connect { gap: 0 20px; }
  .connect div { gap: 20px; }
}
@media (max-width: 470px) {
  .tools { display: grid; grid-template-columns: auto 1fr; gap: 5px 24px; margin-bottom: 18px; }
  .intro { gap: 14px; padding-bottom: 28px; }
  .actions { gap: 9px; }
  .actions a { font-size: .9rem; padding-inline: .8em; }
}
@media (max-width: 360px) {
  .actions .primary svg { display: none; }
  .actions a { padding-inline: .64em; }
}
</style>
