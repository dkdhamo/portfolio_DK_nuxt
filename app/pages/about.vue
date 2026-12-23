<template>
  <div>
    <!-- Page Title -->
    <section class="title-section text-left text-sm-center reveal">
      <h1>About <span>me</span></h1>
    </section>

    <!-- Main Content -->
    <section class="main-content reveal">
      <div class="container">

        <SiteBlocks group="about">
          <template #profile>
            <!-- Positioning + impact highlights -->
            <div class="row">
              <SiteBlocks group="profile">
                <template #bio>
                  <div class="col-12 col-lg-7">
                    <template v-if="!personalData.data.value">
                      <AppSkeleton :lines="6" />
                    </template>
                    <template v-else>
                      <div class="d-block d-sm-none mb-4">
                        <picture>
                          <!-- Match the Bootstrap visibility breakpoint without a desktop download. -->
                          <source media="(min-width: 576px)" srcset="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=" />
                          <NuxtImg :src="photo" class="img-fluid main-img-mobile"
                            alt="Dhamodhara Kannan (DK), full stack engineer"
                            width="210" height="210" format="webp" quality="76" loading="eager" fetchpriority="high" />
                        </picture>
                      </div>

                      <p class="signature">{{ info?.firstName || 'Dhamodhara' }} {{ info?.lastName || 'Kannan' }} <span>DK</span></p>
                      <p v-if="info?.currentRole" class="about-role open-sans-font">{{ info.currentRole }}</p>
                      <p class="about-bio open-sans-font">{{ info?.bio }}</p>
                      <p v-if="info?.focus" class="about-focus open-sans-font">{{ info.focus }}</p>

                      <ul class="about-meta list-unstyled open-sans-font">
                        <li v-if="info?.city">
                          <AppGlyph name="map-marker" /> {{ info.city }}
                        </li>
                        <li v-if="info?.email">
                          <AppGlyph name="envelope-open" />
                          <a :href="'mailto:' + info.email">{{ info.email }}</a>
                        </li>
                        <li v-if="info?.linkedinUrl">
                          <AppGlyph name="linkedin" />
                          <a :href="info.linkedinUrl" target="_blank" rel="noopener">LinkedIn</a>
                        </li>
                        <li v-if="info?.githubUrl">
                          <AppGlyph name="github" />
                          <a :href="info.githubUrl" target="_blank" rel="noopener">GitHub</a>
                        </li>
                        <li v-for="link in links" :key="link.url"><a :href="link.url" target="_blank" rel="noopener">{{ link.label }}</a></li>
                      </ul>

                      <div class="about-actions">
                        <a :href="resumeUrl(info?.cvUrl)" target="_blank" rel="noopener" class="btn btn-download">Download resume</a>
                        <NuxtLink to="/contact" class="about-secondary-link" data-track="cta_get_in_touch">Get in touch</NuxtLink>
                      </div>
                    </template>
                  </div>
                </template>
                <template #highlights>
                  <!-- Impact highlights -->
                  <div v-if="highlightList.length" class="col-12 col-lg-5 mt-5 mt-lg-0">
                    <h2 class="text-uppercase custom-title mb-0 ft-wt-600 pb-4">{{ copy.highlights }}</h2>
                    <ul class="highlight-list list-unstyled">
                      <li v-for="h in highlightList" :key="h.id" class="highlight">
                        <span class="highlight__value poppins-font">{{ h.value }}</span>
                        <span class="highlight__label open-sans-font">{{ h.label }}</span>
                      </li>
                    </ul>
                  </div>
                </template>
              </SiteBlocks>

            </div>
          </template>
          <template #skills>
            <!-- Skills, grouped -->
            <div class="row">
              <div class="col-12">
                <h2 class="text-uppercase pb-4 pb-sm-5 mb-3 mb-sm-0 text-left text-sm-center custom-title ft-wt-600">{{ copy.skills }}</h2>
              </div>
              <template v-if="!skillsFetch.data.value">
                <div class="col-12"><AppSkeleton :lines="3" /></div>
              </template>
              <template v-else>
                <div v-for="group in skillGroups" :key="group.category" class="col-12 col-md-6 mb-4">
                  <h3 class="skill-group-title text-uppercase open-sans-font">{{ group.category }}</h3>
                  <ul class="skill-tags list-unstyled">
                    <li v-for="skill in group.items" :key="skill.id" class="skill-tag open-sans-font">
                      {{ skill.name }}
                    </li>
                  </ul>
                </div>
              </template>
            </div>
          </template>
          <template #timeline>
            <!-- Experience & Education -->
            <div class="row">
              <div class="col-12">
                <h2 class="text-uppercase pb-5 mb-0 text-left text-sm-center custom-title ft-wt-600">
                  Experience <span>&</span> Education
                </h2>
              </div>

              <SiteBlocks group="timeline">
                <template #work>
                  <div class="col-12 col-lg-6">
                    <h3 class="resume-col-title text-uppercase open-sans-font mb-4">
                      <AppGlyph name="briefcase" class="mr-2" /> Work Experience
                    </h3>
                    <div class="resume-box">
                      <ul>
                        <li v-for="exp in workList" :key="exp.id">
                          <div class="icon"><AppGlyph name="briefcase" /></div>
                          <span class="time open-sans-font text-uppercase">{{ exp.year }}</span>
                          <h4 class="poppins-font text-uppercase">{{ exp.title }}</h4>
                          <p class="open-sans-font mb-1">{{ exp.company }}</p>
                          <p v-if="exp.description" class="open-sans-font resume-desc">{{ exp.description }}</p>
                        </li>
                      </ul>
                    </div>
                  </div>
                </template>
                <template #education>
                  <div class="col-12 col-lg-6 mt-5 mt-lg-0">
                    <h3 class="resume-col-title text-uppercase open-sans-font mb-4">
                      <AppGlyph name="graduation-cap" class="mr-2" /> Education{{ eduList.some(isCertificate) ? ' & certifications' : '' }}
                    </h3>
                    <div class="resume-box">
                      <ul>
                        <li v-for="exp in eduList" :key="exp.id">
                          <div class="icon"><AppGlyph name="graduation-cap" /></div>
                          <span class="time open-sans-font text-uppercase">{{ exp.year }}</span>
                          <h4 class="poppins-font text-uppercase">{{ exp.title }}</h4>
                          <p class="open-sans-font mb-1">{{ exp.company }}</p>
                          <p v-if="exp.description" class="open-sans-font resume-desc">{{ exp.description }}</p>
                        </li>
                      </ul>
                    </div>
                  </div>
                </template>
              </SiteBlocks>

            </div>
          </template>
        </SiteBlocks>

      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
const { copy, links, seo } = useSiteLayout()
import { resumeUrl } from '#shared/resume'

const BASE = SITE_URL

const [personalData, skillsFetch, experienceFetch] = await Promise.all([
  useFetch('/api/content/personal', { key: 'personal' }),
  useFetch('/api/content/skills', { key: 'skills' }),
  useFetch('/api/content/experience', { key: 'experience' }),
])

const info = computed(() => (personalData.data.value as any)?.info)
const photo = computed(() => info.value?.profileImageUrl || '/img/blog/edited_pp.jpg')
const image = useImage()
useHead(() => ({
  link: [{
    rel: 'preload', as: 'image', media: '(max-width: 575.98px)', fetchpriority: 'high',
    imagesrcset: image.getSizes(photo.value, {
      modifiers: { width: 210, height: 210, format: 'webp', quality: 76 },
    }).srcset,
  }],
}))
const highlightList = computed(() => (personalData.data.value as any)?.highlights || [])
const skillsList = computed(() => (skillsFetch.data.value as any[]) || [])
const experienceList = computed(() => (experienceFetch.data.value as any[]) || [])

const workList = computed(() => experienceList.value.filter((e: any) => e.type === 'work'))
const isCertificate = (entry: { type: string }) => entry.type === 'certification'
const eduList = computed(() => experienceList.value.filter((e: any) => ['education','certification'].includes(e.type)))

// Preserve the admin's sortOrder for both the groups and the tags inside them.
const skillGroups = computed(() => {
  const groups: { category: string; items: any[] }[] = []
  for (const skill of skillsList.value) {
    const category = skill.category || 'Other'
    let group = groups.find((g) => g.category === category)
    if (!group) {
      group = { category, items: [] }
      groups.push(group)
    }
    group.items.push(skill)
  }
  return groups
})

const ogImage = computed(() => {
  const img = info.value?.profileImageUrl || '/img/blog/edited_pp.jpg'
  return img.startsWith('http') ? img : `${BASE}${img}`
})

const { seoTitle, seoDescription } = seo('about', 'About Dhamodhara Kannan (DK) — Full Stack Engineer in Chennai', () => info.value?.bio ||
  'Who is Dhamodhara Kannan (DK)? A full-stack software engineer in Chennai working across .NET, Node.js, Java, React and TypeScript. Skills, experience and education.')

useSeoMeta({
  title: seoTitle,
  description: seoDescription,
  ...socialMeta({
    title: seoTitle.value,
    description: seoDescription.value,
    url: `${BASE}/about`,
    image: ogImage.value,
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
.signature { display:flex; flex-wrap:wrap; align-items:center; gap:12px; font-size:clamp(1.32rem,2.3vw,1.8rem); font-weight:600; letter-spacing:-.035em; }
.signature span { color:var(--brand); border-left:1px solid #647570; padding-left:12px; font:600 .82em/1.1 monospace; }
@media(prefers-reduced-motion:no-preference) {
  .signature span { animation: sign-in .48s var(--motion); }
  @keyframes sign-in { from { opacity:.5; translate:-6px 0; } }
}
.main-content .container > .row + .row { border-top:1px solid #394442; margin-top:44px; padding-top:44px; }
.main-content .container > .row > div:only-child { flex:0 0 100%; max-width:100%; }
</style>
