<template>
  <div class="contact-page">
    <SiteBlocks group="contact">
      <template #channels>
        <div class="channels">
          <h1>{{ copy.talk }}</h1>
          <p>{{ copy.note }}</p>
          <ul>
            <li v-if="info?.contactEmail"><a :href="'mailto:' + info.contactEmail">{{ info.contactEmail }}</a></li>
            <li v-if="info?.phone"><a :href="'tel:' + info.phone.replace(/[^+\d]/g, '')">{{ info.phone }}</a></li>
            <li v-if="info?.linkedinUrl"><a :href="info.linkedinUrl" target="_blank" rel="noopener">LinkedIn</a></li>
            <li v-if="info?.githubUrl"><a :href="info.githubUrl" target="_blank" rel="noopener">GitHub</a></li>
            <li v-for="link in links" :key="link.url"><a :href="link.url" target="_blank" rel="noopener">{{ link.label }}</a></li>
          </ul>
          <SceneView ref="scene" poster="scene-mail" :make="scenes => scenes.mailScenery(letter)" tip="The letter fills in as you write" />
        </div>
      </template>
      <template #form>
        <form class="contactform" :class="{ delivered: sent }" :aria-busy="sending" novalidate @input="sent = false" @submit.prevent="submitForm">
          <SiteBlocks group="fields">
              <template #name>
                <div>
                  <label for="contact-name">{{ copy.name }}</label>
                  <input id="contact-name" v-model="form.name" name="name" type="text" autocomplete="name" required :readonly="sending" :maxlength="contactLimits.name"
                    :aria-describedby="errors.name ? 'contact-name-error' : undefined" :aria-invalid="errors.name ? 'true' : undefined"
                    @input="errors.name = ''" @blur="validateField('name')" />
                  <span v-if="errors.name" id="contact-name-error" class="problem" role="alert">{{ errors.name }}</span>
                </div>
              </template>
              <template #email>
                <div>
                  <label for="contact-email">{{ copy.email }}</label>
                  <input id="contact-email" v-model="form.email" name="email" type="email" autocomplete="email" required :readonly="sending" :maxlength="contactLimits.email"
                    :aria-describedby="errors.email ? 'contact-email-error' : undefined" :aria-invalid="errors.email ? 'true' : undefined"
                    @input="errors.email = ''" @blur="validateField('email')" />
                  <span v-if="errors.email" id="contact-email-error" class="problem" role="alert">{{ errors.email }}</span>
                </div>
              </template>
              <template #subject>
                <div class="wide">
                  <label for="contact-subject">{{ copy.subject }}</label>
                  <input id="contact-subject" v-model="form.subject" name="subject" type="text" autocomplete="off" :readonly="sending" :maxlength="contactLimits.subject"
                    :aria-describedby="errors.subject ? 'contact-subject-error' : undefined" :aria-invalid="errors.subject ? 'true' : undefined"
                    @input="errors.subject = ''" @blur="validateField('subject')" />
                  <span v-if="errors.subject" id="contact-subject-error" class="problem" role="alert">{{ errors.subject }}</span>
                </div>
              </template>
              <template #message>
                <div class="wide">
                  <label for="contact-message">{{ copy.message }}</label>
                  <textarea id="contact-message" v-model="form.message" name="message" rows="6" required :readonly="sending" :maxlength="contactLimits.message"
                    :aria-describedby="errors.message ? 'contact-message-error' : undefined" :aria-invalid="errors.message ? 'true' : undefined"
                    @input="errors.message = ''" @blur="validateField('message')" />
                  <span v-if="errors.message" id="contact-message-error" class="problem" role="alert">{{ errors.message }}</span>
                </div>
              </template>
          </SiteBlocks>
          <button type="submit" :disabled="sending || sent" class="send" :class="{ sending, sent }">{{ sending ? 'Sending…' : sent ? 'Message sent' : copy.send }}</button>
        </form>
      </template>
    </SiteBlocks>
  </div>
</template>

<script setup lang="ts">
const { copy, links, seo } = useSiteLayout()
import { defaultHome, type Homepage } from '#shared/home'
import { contactError, contactLimits, type ContactField } from '#shared/contact'

const BASE = SITE_URL

const { data } = await useFetch('/api/content/personal', { key: 'personal' })
const published = useNuxtData<Homepage>('published-home')
provide(switch3DKey, use3D(() => (published.data.value ?? defaultHome()).world.enabled))
const info = computed(() => data.value?.info)

const { seoTitle, seoDescription } = seo('contact', 'Contact Dhamodhara Kannan (DK) — Hire a Full Stack Engineer',
  () => 'Contact Dhamodhara Kannan (DK), a full-stack software engineer in Chennai, India, about engineering roles, contract work and collaboration. Replies within a couple of days.')

useSeoMeta({
  title: seoTitle,
  description: seoDescription,
  ...socialMeta({
    title: seoTitle.value,
    description: seoDescription.value,
    url: `${BASE}/contact`,
    image: absoluteUrl('/img/blog/edited_pp.jpg'),
  }),
})

useHead({
  bodyAttrs: { class: 'contact' },
  link: [{ rel: 'canonical', href: `${BASE}/contact` }],
  script: [
    {
      type: 'application/ld+json',
      innerHTML: computed(() =>
        JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'ContactPage',
          '@id': `${BASE}/contact#contactpage`,
          url: `${BASE}/contact`,
          name: seoTitle.value,
          description: seoDescription.value,
          inLanguage: 'en',
          isPartOf: { '@id': `${SITE_URL}/#website` },
          about: { '@id': `${SITE_URL}/#person` },
          mainEntity: {
            '@type': 'Person',
            '@id': `${SITE_URL}/#person`,
            name: 'Dhamodhara Kannan',
            alternateName: NAME_VARIANTS,
            email: info.value?.contactEmail || info.value?.email || undefined,
            telephone: info.value?.phone || undefined,
            url: SITE_URL,
          },
        }),
      ),
    },
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify(
        breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Contact', path: '/contact' },
        ]),
      ),
    },
  ],
})

const form = reactive({ name: '', email: '', subject: '', message: '' })
const errors = reactive({ name: '', email: '', subject: '', message: '' })
const sent = ref(false)
const sending = ref(false)
/** A question the homepage could not answer arrives here as the start of the message. */
const handover = useHandover()
onMounted(() => {
  if (handover.value && !form.message) form.message = handover.value.slice(0, contactLimits.message)
  handover.value = ''
})

function validateField(field: ContactField) {
  errors[field] = contactError(field, form[field])
}

const hasErrors = computed(() => Object.values(errors).some(Boolean))

/** The 3D letter gets a line for each finished field. */
const letter = { lines: [false, false, false], sent: false }
const scene = ref<{ wake: () => void }>()
watch([form, sent], () => {
  letter.lines = sent.value ? [true, true, true] : (['name', 'email', 'message'] as const).map(field => !contactError(field, form[field]))
  letter.sent = sent.value
  scene.value?.wake()
})

const { show: showToast } = useToast()

async function submitForm() {
  if (sending.value || sent.value) return
  for (const field of Object.keys(form) as ContactField[]) validateField(field)
  if (hasErrors.value) {
    await nextTick()
    document.querySelector<HTMLElement>('.contactform [aria-invalid=true]')?.focus()
    return
  }
  sending.value = true
  try {
    await $fetch('/api/contact', { method: 'POST', body: form })
    sent.value = true
    showToast('Message sent successfully!', 'success')
    form.name = ''
    form.email = ''
    form.subject = ''
    form.message = ''
    errors.name = ''
    errors.email = ''
    errors.subject = ''
    errors.message = ''
  } catch (error) {
    const status = (error as { statusCode?: number }).statusCode
    showToast(status === 429 ? 'Too many messages. Please wait a few minutes and try again.'
      : 'Unable to send your message. Please try again.', 'error')
  } finally {
    sending.value = false
  }
}
</script>

<style scoped>
.contact-page, .contact-page :deep(*) { box-sizing: border-box; }
.contact-page { background: var(--sky-connect); margin-top: -75px; padding: calc(75px + 48px) max(var(--gutter), (100% - 1440px) / 2 + var(--gutter)) clamp(48px, 6vw, 84px); display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr); gap: 32px clamp(28px, 5vw, 84px); align-items: start; overflow-wrap: anywhere; }
.contact-page > :only-child { grid-column: 1 / -1; }
h1 { font-size: clamp(2.2rem, 4.8vw, 4.2rem); font-weight: 680; font-stretch: 122%; letter-spacing: -.022em; line-height: 1; margin: 0; }
p { font-size: 1.125rem; line-height: 1.58; color: #e6e5dd; margin: 20px 0 0; max-width: 48ch; }
ul { list-style: none; display: flex; flex-wrap: wrap; gap: 0 24px; margin: 16px 0 0; padding: 0; }
ul a { display: inline-flex; align-items: center; min-height: 44px; color: var(--paper); font-weight: 600; text-decoration: underline; text-decoration-color: var(--brand); text-decoration-thickness: 2px; text-underline-offset: 6px; }
ul a:hover { color: var(--brand-soft); }
.scene-view { width: min(100%, 460px); aspect-ratio: 8 / 6.6; margin-top: 8px; }
.contactform { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px 16px; background: var(--paper); color: #14201e; border-radius: 18px; padding: clamp(20px, 3vw, 38px); }
.wide, .contactform > :only-child { grid-column: 1 / -1; }
label { display: block; font-weight: 600; font-size: 1rem; margin-bottom: 7px; }
input, textarea { display: block; width: 100%; min-height: 50px; padding: 12px 14px; border: 1.5px solid #7b8782; border-radius: 9px; background: #fff; color: #14201e; font: inherit; font-size: 1.0625rem; line-height: 1.45; }
textarea { resize: vertical; max-height: 60vh; field-sizing: content; min-height: 168px; }
input:focus, textarea:focus { outline: 3px solid var(--brand-deep); outline-offset: 2px; border-color: #14201e; }
[aria-invalid=true] { border-color: #b3261e; }
.problem { display: block; margin-top: 6px; color: #a11d16; font-weight: 550; font-size: .9375rem; }
.send { justify-self: start; min-height: 50px; padding: 0 24px; border: 0; border-radius: 8px; background: var(--brand); color: #1a0f07; font: inherit; font-weight: 650; font-size: 1.0625rem; cursor: pointer; }
.send:enabled:hover { background: var(--brand-light); }
.send:disabled { cursor: default; } .send.sent { background: #8edfc0; }
@media (max-width: 899px) {
  .contact-page { margin-top: -67px; padding-top: calc(67px + 26px); grid-template-columns: minmax(0, 1fr); gap: 22px; }
  .channels { display: grid; grid-template-columns: minmax(0, 1fr) 128px; column-gap: 12px; }
  .channels > p, .channels > ul { grid-column: 1 / -1; }
  .channels .scene-view { grid-area: 1 / 2; width: 100%; margin: -14px 0 0; aspect-ratio: 1; }
  .channels :deep(.tip) { display: none; }
  h1 { align-self: center; }
}
@media (max-width: 600px) { .contactform { grid-template-columns: minmax(0, 1fr); } .send { width: 100%; } }
@media (prefers-reduced-motion: no-preference) { .send { transition: background-color .2s; } }
</style>
