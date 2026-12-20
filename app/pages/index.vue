<template>
  <div class="landing site-width">
    <SiteBlocks group="homepage">
      <template #intro>
        <section class="intro" :class="{ flipped: blocks('hero')[0] === 'introduction' }" aria-labelledby="intro-name">
          <SiteBlocks group="hero">
            <template #portrait>
              <div class="showcase">
                <HomePortrait :src="info?.profileImageUrl" :name="fullName" />
                <button class="tour" type="button" aria-haspopup="dialog" @click="openTour">
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true">
                    <path d="M12 2 2 7v10l10 5 10-5V7zM2 7l10 5 10-5M12 12v10M7 4.5l10 5v5" />
                  </svg>
                  {{ copy.tour }} <span aria-hidden="true">↗</span>
                </button>
              </div>
            </template>
            <template #introduction>
              <div class="copy">
                <p class="role">{{ role }}</p>
                <h1 id="intro-name">{{ firstName }} <br />{{ lastName }} <span>(DK)</span></h1>
                <p class="tagline">{{ tagline }}</p>
                <ul class="tools" aria-label="Selected technologies">
                  <li v-for="(tool, i) in home.technologies" :key="i">{{ tool }}</li>
                  <li v-if="blocks('homepage').includes('ai') && blocks('ai').includes('retrieval')"><a href="#retrieval">{{ copy.search }} ↓</a></li>
                </ul>
                <div class="actions">
                  <SiteBlocks group="actions">
                    <template #projects>
                      <NuxtLink prefetch-on="interaction" class="primary" to="/portfolio" data-track="cta_explore_work">
                        {{ copy.projects }}
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                          <path d="M2 12h19m-8-8 8 8-8 8" />
                        </svg>
                      </NuxtLink>
                    </template>
                    <template #contact>
                      <NuxtLink prefetch-on="interaction" to="/contact" data-track="cta_get_in_touch">{{ copy.contact }}</NuxtLink>
                    </template>
                  </SiteBlocks>

                </div>
              </div>
            </template>
          </SiteBlocks>

        </section>

        <dialog ref="tour" aria-labelledby="tour-name" @close="showTour = false">
          <header>
            <h2 id="tour-name">Inside my projects</h2>
            <button class="dismiss" type="button" aria-label="Close project tour" autofocus @click="tour?.close()">×</button>
          </header>
          <LazyProjectTheater v-if="showTour" />
        </dialog>
      </template>
      <template #impact>
        <HomeImpact :outcomes="home.impact" />
      </template>
      <template #ai>
        <HomeAppliedAI :home="home" />
      </template>
      <template #background>
        <HomeBackground :expertise="home.expertise" :entries="experienceFetch.data.value ?? []" />
      </template>
      <template #connect>
        <section class="connect" aria-label="More about DK">
          <SiteBlocks group="connect">
            <template #about>
              <NuxtLink prefetch-on="interaction" to="/about" data-track="cta_more_about_me">{{ copy.about }} <span aria-hidden="true">→</span></NuxtLink>
            </template>
            <template #linkedin>
              <a v-if="info?.linkedinUrl" :href="info.linkedinUrl" target="_blank" rel="noopener" data-track="social:linkedin">LinkedIn</a>
            </template>
            <template #github>
              <a v-if="info?.githubUrl" :href="info.githubUrl" target="_blank" rel="noopener" data-track="social:github">GitHub</a>
            </template>
            <template #contact>
              <NuxtLink prefetch-on="interaction" to="/contact">Contact</NuxtLink>
            </template>
          </SiteBlocks>

        </section>
      </template>
    </SiteBlocks>

  </div>
</template>

<script setup lang="ts">
const { blocks, copy } = useSiteLayout()
import { homepageIntro } from '#shared/intro'

import { defaults, type Homepage } from '#shared/home'
const tour = ref<HTMLDialogElement>()
const showTour = ref(false)
function openTour() {
  showTour.value = true
  tour.value?.showModal()
}
onBeforeRouteLeave(() => { tour.value?.close() })

const BASE = SITE_URL
const [{ data }, skillsFetch, experienceFetch, homeFetch] = await Promise.all([
  useFetch('/api/content/personal'),
  useFetch('/api/content/skills'),
  useFetch('/api/content/experience'),
  useNuxtData<Homepage>('published-home'),
])
const home = computed<Homepage>(() => homeFetch.data.value ?? defaults)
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
html:has(.landing dialog[open]) { overflow: hidden; }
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
.connect { gap: 8px 20px; justify-content:flex-start; }
.connect > a:first-child { margin-right:auto; }
.intro .copy:only-child { grid-column:1/-1; }
@media(min-width:761px) {
  .intro.flipped { grid-template-columns:40% minmax(0,1fr); }
  .intro.flipped .copy:not(:only-child) { grid-area:1/2; }
}
</style>
<style scoped>
.showcase { position:relative; min-width:0; }
.tour {
  position:absolute; right:3%; bottom:6%; display:flex; align-items:center; gap:10px; min-height:46px;
  padding:8px 15px; border:1px solid #74887e; color:var(--paper); background:#132221;
  border-radius:30px; font-size:.9rem; font-weight:600; box-shadow:0 8px 24px #050b0ba8;
}
.tour svg,.tour span { color:var(--brand); }
.tour:hover { border-color:var(--brand); }
dialog { width:min(1080px,94vw); max-height:92dvh; padding:clamp(16px,3vw,32px); background:#101918; color:var(--paper); border:1px solid #526862; border-radius:20px; overscroll-behavior:contain; }
dialog::backdrop { background:#030807da; }
dialog header { display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; gap:12px; }
dialog h2 { font-size:clamp(1.35rem,3vw,1.9rem); font-weight:600; margin:0; letter-spacing:-.04em; }
.dismiss { flex:none; border:1px solid #60776e; color:white; background:#1c302b; border-radius:50%; width:44px; height:44px; font-size:24px; }
@media(scripting:none) { .tour { display:none; } }
@media(max-width:760px) {
  .showcase { display:flex; align-items:center; gap:10px; justify-content:center; }
  .showcase :deep(.portrait) { margin-inline:0; }
  .tour { position:static; max-width:126px; padding:8px 10px; font-size:.83rem; gap:6px; text-align:left; }
  .tour svg { flex-shrink:0; }
  .tour span { display:none; }
}
@media(prefers-reduced-motion:no-preference) {
  .tour svg { transition:rotate .44s var(--motion); }
  .tour:is(:hover,:focus-visible) svg { rotate:60deg; }
  .tour { transition:border-color .24s,translate .24s; }
  .tour:hover { translate:0 -3px; }
  dialog[open] { animation:open-view .32s var(--motion); }
  @keyframes open-view { from { opacity:.45; transform:translateY(10px) scale(.987); } }
}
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
.connect { justify-content: flex-start; gap:8px 20px; padding-block: clamp(32px, 4vw, 60px); }
.connect a { color: var(--paper); padding-block: 10px; font-size: 1rem; }
.connect > a[data-track="cta_more_about_me"] { font-size: clamp(1.3rem, 2.3vw, 2rem); font-weight: 600; letter-spacing: -.04em; }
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
  .connect { flex-wrap:wrap; }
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
