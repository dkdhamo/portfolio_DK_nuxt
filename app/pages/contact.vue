<template>
  <div>
    <!-- Page Title -->
    <section class="title-section text-left text-sm-center reveal">
      <h1>Get in <span>touch</span></h1>
    </section>

    <!-- Main Content -->
    <section class="main-content reveal reach">
      <div class="container">
        <div class="row">
          <SiteBlocks group="contact">
            <template #channels>
              <!-- Left: Contact Info -->
              <div class="col-12 col-lg-4 channels">
                <div aria-hidden="true" class="mail" :class="{ sent, sending }">
                  <span class="flap"></span><span class="paper"></span><span class="fold"></span>
                </div>
                <h2 class="text-uppercase custom-title mb-0 ft-wt-600 pb-3">{{ copy.talk }}</h2>
                <p class="open-sans-font mb-4">
                  {{ copy.note }}
                </p>
                <div class="contactinfo open-sans-font">
                  <ul class="list-unstyled">
                    <li class="media">
                      <AppGlyph name="envelope-open" class="align-self-start mr-3" />
                      <span class="media-body">{{ info?.contactEmail || 'webtechians.dev@gmail.com' }}</span>
                    </li>
                    <li v-if="info?.phone" class="media mt-2">
                      <AppGlyph name="phone-square" class="align-self-start mr-3" />
                      <span class="media-body">{{ info?.phone }}</span>
                    </li>
                  </ul>
                </div>
                <ul class="social list-unstyled pt-1">
                  <li v-if="info?.linkedinUrl">
                    <a :href="info.linkedinUrl" target="_blank" rel="noopener" aria-label="LinkedIn profile">
                      <AppGlyph name="linkedin" />
                    </a>
                  </li>
                  <li v-if="info?.githubUrl">
                    <a :href="info.githubUrl" target="_blank" rel="noopener" aria-label="GitHub profile">
                      <AppGlyph name="github" />
                    </a>
                  </li>
                  <li v-for="link in links" :key="link.url" class="named"><a :href="link.url" target="_blank" rel="noopener">{{ link.label }}</a></li>
                </ul>
              </div>
            </template>
            <template #form>
              <!-- Right: Contact Form -->
              <div class="col-12 col-lg-8">
                <form class="contactform" :class="{ delivered: sent }" :aria-busy="sending" novalidate @input="sent = false" @submit.prevent="submitForm">
                  <div class="row">
                    <SiteBlocks group="fields">
                      <template #name>
                        <div class="col-12 col-sm-6">
                          <label for="contact-name" class="field-label">{{ copy.name }}</label>
                          <input
                            id="contact-name" required
                            :readonly="sending" v-model="form.name"
                            type="text"
                            name="name"
                            :maxlength="contactLimits.name"
                            @input="errors.name = ''"
                            :class="['form-control', { 'has-error': errors.name }]"
                            autocomplete="name"
                            :aria-describedby="errors.name ? 'contact-name-error' : undefined"
                            :aria-invalid="errors.name ? 'true' : undefined"
                            @blur="validateField('name')"
                          />
                          <span v-if="errors.name" id="contact-name-error" class="field-error" role="alert">{{ errors.name }}</span>
                        </div>
                      </template>
                      <template #email>
                        <div class="col-12 col-sm-6">
                          <label for="contact-email" class="field-label">{{ copy.email }}</label>
                          <input
                            id="contact-email" required
                            :readonly="sending" v-model="form.email"
                            type="email"
                            name="email"
                            :maxlength="contactLimits.email"
                            @input="errors.email = ''"
                            :class="['form-control', { 'has-error': errors.email }]"
                            autocomplete="email"
                            :aria-describedby="errors.email ? 'contact-email-error' : undefined"
                            :aria-invalid="errors.email ? 'true' : undefined"
                            @blur="validateField('email')"
                          />
                          <span v-if="errors.email" id="contact-email-error" class="field-error" role="alert">{{ errors.email }}</span>
                        </div>
                      </template>
                      <template #subject>
                        <div class="col-12">
                          <label for="contact-subject" class="field-label">{{ copy.subject }}</label>
                          <input
                            id="contact-subject"
                            :readonly="sending" v-model="form.subject"
                            type="text"
                            name="subject"
                            :maxlength="contactLimits.subject"
                            @input="errors.subject = ''"
                            :class="['form-control', { 'has-error': errors.subject }]"
                            :aria-describedby="errors.subject ? 'contact-subject-error' : undefined"
                            :aria-invalid="errors.subject ? 'true' : undefined"
                            @blur="validateField('subject')"
                            autocomplete="off"
                          />
                          <span v-if="errors.subject" id="contact-subject-error" class="field-error" role="alert">{{ errors.subject }}</span>
                        </div>
                      </template>
                      <template #message>
                        <div class="col-12">
                          <label for="contact-message" class="field-label">{{ copy.message }}</label>
                          <textarea
                            id="contact-message" required
                            :readonly="sending" v-model="form.message"
                            name="message"
                            :maxlength="contactLimits.message"
                            @input="errors.message = ''"
                            :class="['form-control', { 'has-error': errors.message }]"
                            rows="4"
                            :aria-describedby="errors.message ? 'contact-message-error' : undefined"
                            :aria-invalid="errors.message ? 'true' : undefined"
                            @blur="validateField('message')"
                          ></textarea>
                          <span v-if="errors.message" id="contact-message-error" class="field-error" role="alert">{{ errors.message }}</span>
                        </div>
                      </template>
                    </SiteBlocks>

                    <div class="col-12">
                      <button type="submit" :disabled="sending || sent" class="send" :class="{ sending, sent }">
                        <span :key="sending ? 'busy' : sent ? 'done' : 'ready'" class="action-label">{{ sending ? 'Sending…' : sent ? 'Message sent' : copy.send }}</span>
                        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                          <path :d="sending ? 'M21 12a9 9 0 1 1-9-9' : sent ? 'M4 12l6 6L21 5' : 'M3 10L21 3l-7 18-3-8zM11 13L21 3'" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            </template>
          </SiteBlocks>

        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
const { copy, links, seo } = useSiteLayout()
import { contactError, contactLimits, type ContactField } from '#shared/contact'

const BASE = SITE_URL

const { data } = await useFetch('/api/content/personal', { key: 'personal' })
const info = computed(() => (data.value as any)?.info)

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

function validateField(field: ContactField) {
  errors[field] = contactError(field, form[field])
}

const hasErrors = computed(() => Object.values(errors).some(Boolean))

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
.reach { padding-bottom: clamp(42px,7vw,92px); }
.channels { padding-bottom: 28px; }
.channels p { max-width: 42ch; color: #c3d0ce; line-height: 1.65; }
.contactform { padding: clamp(18px,3vw,34px); background: linear-gradient(135deg,#192422,#131b1a); border: 1px solid #344644; border-radius: 18px; }
.contactform .row { row-gap: 20px; margin-inline: -9px; }
.contactform .row > div { padding-inline: 9px; }
.contactform .field-label { color: #ecf1ed; margin-bottom: 7px; font-weight: 500; }
.reach .contactform :is(input,textarea).form-control {
  padding: 12px 14px; margin: 0; height: auto; min-height: 48px; background: #0e1615;
  color: #fff; border: 1px solid #647773; border-radius: 9px; line-height: 1.5;
}
.reach .contactform textarea.form-control { min-height: 140px; max-height: 50vh; resize: vertical; overflow: auto; field-sizing: content; }
.reach .contactform .form-control:focus { outline: 2px solid var(--brand) !important; outline-offset: 3px; box-shadow: none; }
.reach .contactform .field-error { margin: 7px 0 0; color: #ffab9f; }
.send { display: inline-flex; align-items: center; justify-content: center; gap: 18px; border-radius: 9px; background: var(--brand);
  min-height: 50px; padding: 12px 22px; border: none; color: #101515; font-weight: 600; cursor: pointer; transition: background .2s, translate .2s; }
.send.sent { background: #94dcc7; }
.send:disabled { cursor: default; }
.send svg { transition: transform .28s var(--motion); }
.send:enabled:is(:hover,:focus-visible) { background: #ffac70; translate: 0 -2px; }
.send:enabled:is(:hover,:focus-visible) svg { transform: translate(4px,-3px) rotate(9deg); }
.sending svg { animation: send-turn .8s linear infinite; }
@keyframes send-turn { to { rotate: 1turn; } }
@media(max-width: 575px) { .send { width: 100%; } }
.mail { position: relative; perspective: 360px; width: 82px; height: 54px; margin: 34px 0 32px;
  background: #854221; border-radius: 5px; transform: rotate(-8deg); }
.mail span { position: absolute; inset: 0; }
.flap { background: linear-gradient(#da7038,#8e3916); clip-path: polygon(0 0,100% 0,50% 70%); transform-origin: top; transform: rotateX(153deg); }
.mail .paper { inset: -9px 8px 5px; border-radius: 4px; background: linear-gradient(#477269,#477269) 11px 10px/55% 2px no-repeat, linear-gradient(#477269,#477269) 11px 16px/40% 2px no-repeat,#c6e4dd; }
.fold { background: linear-gradient(32deg,#f18b48 46%,transparent 47%),linear-gradient(-32deg,#fead6f 46%,transparent 47%),#cb6835;
  border-radius: 5px; clip-path: polygon(0 0,50% 56%,100% 0,100% 100%,0 100%); }
.mail.sent .paper { transform: translateY(12px); }
.mail.sent .flap { transform: rotateX(0deg); z-index: 2; }
@media(max-width:991px) { .mail { float: right; scale: .68; margin: 6px 0 0 10px; } }
@media(prefers-reduced-motion:no-preference) {
  .mail .paper, .mail .flap { transition: transform .36s var(--motion); }
  .reach:focus-within .mail:not(.sent) .paper, .mail:not(.sent):hover .paper { transform: translateY(-10px); }
  .mail.sent { animation: dispatch .65s .32s both; }
  @keyframes dispatch { 50% { translate: 22px -12px; rotate: 12deg; } }
}

.contactform:has(:focus-visible) { border-color:#728e87; }
.contactform .row > div:focus-within .field-label { color:var(--brand); }
.contactform .row > div:has([aria-invalid=true]) .field-label { color:#ffb6a6; }
.contactform.delivered { border-color:#8ddbc1; }
.contactform .sent { background:#a8e5cd; color:#10201d; }
@media (prefers-reduced-motion:no-preference) {
  .contactform { transition: border-color .3s, box-shadow .3s; }
  .field-label { display:inline-block; transition:color .2s,translate .24s var(--motion); }
  .contactform .row > div:focus-within .field-label { translate: 3px -2px; }
  .contactform.delivered { animation: delivered .72s ease-out; }
  .send .action-label { animation: label-in .26s var(--motion); }
  .send.sent svg path { stroke-dasharray:32; animation: check-in .46s ease-out; }
  .send.sending { background-image:linear-gradient(100deg,var(--brand) 20%,var(--brand-light) 50%,var(--brand) 80%); animation: sending-light 1.2s linear infinite; }
  @keyframes sending-light { from { background-position:100% 0; } to { background-position:0 0; } }
  @keyframes check-in { from { stroke-dashoffset:32; } }
  @keyframes label-in { from { opacity:.5; translate:0 4px; } }
  @keyframes delivered { 40% { box-shadow:0 0 0 5px #8ddbc122; } }
}
.reach .container > .row > div:only-child { flex:0 0 100%; max-width:100%; }
</style>
