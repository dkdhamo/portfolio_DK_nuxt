<template>
  <div class="contact-page">
    <SiteBlocks group="contact">
      <template #channels>
        <div class="channels">
          <h1>{{ copy.talk }}</h1>
          <p>{{ copy.note }}</p>
          <ul>
            <li v-if="info?.city" class="city">{{ info.city }}</li>
            <li v-if="info?.contactEmail"><a :href="'mailto:' + info.contactEmail">{{ info.contactEmail }}</a></li>
            <li v-if="info?.phone"><a :href="'tel:' + info.phone.replace(/[^+\d]/g, '')">{{ info.phone }}</a></li>
            <li v-if="info?.linkedinUrl"><a :href="info.linkedinUrl" target="_blank" rel="noopener">LinkedIn&nbsp;<span aria-hidden="true">↗</span></a></li>
            <li v-if="info?.githubUrl"><a :href="info.githubUrl" target="_blank" rel="noopener">GitHub&nbsp;<span aria-hidden="true">↗</span></a></li>
            <li v-for="link in links" :key="link.url"><a :href="link.url" target="_blank" rel="noopener">{{ link.label }}&nbsp;<span aria-hidden="true">↗</span></a></li>
          </ul>
          <SceneView ref="scene" poster="scene-mail" phone :make="scenes => scenes.mailScenery(letter)" :tip="tip" @pick="writeNext" />
        </div>
      </template>
      <template #form>
        <form ref="paper" class="contactform" :class="{ sending, delivered: sent, refused }" :aria-busy="sending" method="post" action="/api/contact" :novalidate="ready"
          @input="typed" @focusin="focused" @focusout="focused()" @animationend.self="refused = false" @submit.prevent="submitForm">
          <div class="filled" :style="{ '--done': sent ? 1 : done / 3 }" aria-hidden="true" />
          <p id="sent" class="arrived" tabindex="-1">Thank you. Your message has arrived. I will reply to the address you gave.</p>
          <SiteBlocks group="fields">
              <template #name>
                <div>
                  <label for="contact-name">{{ copy.name }}<svg class="tick" :class="{ on: finished.name }" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path pathLength="1" d="M3 9.5l4 4L15 5" /></svg></label>
                  <input id="contact-name" v-model="form.name" name="name" type="text" autocomplete="name" required minlength="2" :readonly="sending" :maxlength="contactLimits.name"
                    :aria-describedby="errors.name ? 'contact-name-error' : undefined" :aria-invalid="errors.name ? 'true' : undefined"
                    @input="errors.name = ''" @blur="left('name', $event)" />
                  <span v-if="errors.name" id="contact-name-error" class="problem" role="alert">{{ errors.name }}</span>
                </div>
              </template>
              <template #email>
                <div>
                  <label for="contact-email">{{ copy.email }}<svg class="tick" :class="{ on: finished.email }" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path pathLength="1" d="M3 9.5l4 4L15 5" /></svg></label>
                  <input id="contact-email" v-model="form.email" name="email" type="email" autocomplete="email" required :readonly="sending" :maxlength="contactLimits.email"
                    :aria-describedby="errors.email ? 'contact-email-error' : undefined" :aria-invalid="errors.email ? 'true' : undefined"
                    @input="errors.email = ''" @blur="left('email', $event)" />
                  <span v-if="errors.email" id="contact-email-error" class="problem" role="alert">{{ errors.email }}</span>
                </div>
              </template>
              <template #subject>
                <div class="wide">
                  <label for="contact-subject">{{ copy.subject }}<svg class="tick" :class="{ on: finished.subject }" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path pathLength="1" d="M3 9.5l4 4L15 5" /></svg></label>
                  <input id="contact-subject" v-model="form.subject" name="subject" type="text" autocomplete="off" :readonly="sending" :maxlength="contactLimits.subject"
                    :aria-describedby="errors.subject ? 'contact-subject-error' : undefined" :aria-invalid="errors.subject ? 'true' : undefined"
                    @input="errors.subject = ''" @blur="left('subject', $event)" />
                  <span v-if="errors.subject" id="contact-subject-error" class="problem" role="alert">{{ errors.subject }}</span>
                </div>
              </template>
              <template #message>
                <div class="wide">
                  <label for="contact-message">{{ copy.message }}<svg class="tick" :class="{ on: finished.message }" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path pathLength="1" d="M3 9.5l4 4L15 5" /></svg></label>
                  <textarea id="contact-message" v-model="form.message" name="message" rows="6" required minlength="10" :readonly="sending" :maxlength="contactLimits.message"
                    :aria-describedby="errors.message ? 'contact-message-error' : undefined" :aria-invalid="errors.message ? 'true' : undefined"
                    @input="errors.message = ''" @blur="left('message', $event)" />
                  <span v-if="errors.message" id="contact-message-error" class="problem" role="alert">{{ errors.message }}</span>
                </div>
              </template>
          </SiteBlocks>
          <div class="trap" aria-hidden="true"><label for="contact-website">Leave this empty</label><input id="contact-website" v-model="trap" name="website" type="text" tabindex="-1" autocomplete="off" data-1p-ignore data-lpignore="true" /></div>
          <button type="submit" :disabled="sending || sent" class="send" @pointerdown="pressed = $event.timeStamp" :class="{ sending, sent }"><span>{{ sending ? 'Sending…' : sent ? 'Message sent' : copy.send }}</span><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path :d="sent ? 'M4 10.5l4 4L16 6' : 'M3 10h13M11 5l5 5-5 5'" /></svg></button>
          <p v-if="lost" class="lost" role="alert">Your message has not arrived. Your text is still here, so please try again<template v-if="info?.contactEmail">, or <a :href="ownMail">send it with your own email app</a></template>.</p>
          <p class="receipt" role="status">{{ receipt }}</p>
        </form>
      </template>
    </SiteBlocks>
  </div>
</template>

<script setup lang="ts">
const { copy, links, seo, share } = useSiteLayout()
import { defaultHome, type Homepage } from '#shared/home'
import { homepageIntro } from '#shared/intro'
import { contactError, contactLimits, type ContactField } from '#shared/contact'
import type { Letter } from '~/world/scenery'

const BASE = SITE_URL

const { data } = await useFetch('/api/content/personal', piece('personal'))
needs()
const published = useNuxtData<Homepage>('published-home')
provide(switch3DKey, use3D(() => (published.data.value ?? defaultHome()).world.enabled))
const info = computed(() => data.value?.info)

const { seoTitle, seoDescription } = seo('contact', `Contact Dhamodhara Kannan (DK), ${homepageIntro(info.value).role}`,
  () => `Contact Dhamodhara Kannan (DK) ${info.value?.city ? `in ${info.value.city}, ` : ''}about engineering roles, contract work and collaboration. Replies within a couple of days.`)

useSeoMeta({
  title: seoTitle,
  description: seoDescription,
  ...socialMeta({
    title: seoTitle.value,
    description: seoDescription.value,
    url: `${BASE}/contact`,
    image: share('/img/share/contact.jpg'),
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
/** People never see this field. Robots that fill in every field give themselves away. */
const trap = ref('')
/** A question the homepage could not answer arrives here as the start of the message. */
const handover = useHandover()
/** Until this page is ready, the browser checks the form, sends it by itself and comes back to the line with the id "sent". */
const ready = ref(false)
const early = useEarlyText({ name: '#contact-name', email: '#contact-email', subject: '#contact-subject', message: '#contact-message' })
const fields = Object.keys(form) as ContactField[]
/** A half-written message waits in this tab, also after a look at another page or a reload. Only the visitor's browser has it. */
const draft = 'dk-message', loading = !!useNuxtApp().isHydrating
function findDraft() {
  try {
    // The browser has sent the form by itself, and the message has arrived.
    if (loading && location.hash === '#sent') sessionStorage.removeItem(draft)
    const saved = JSON.parse(sessionStorage.getItem(draft) ?? '{}')
    for (const field of fields) if (typeof saved[field] === 'string') form[field] = saved[field].slice(0, contactLimits[field])
  } catch { /* storage may be blocked */ }
}
function keepDraft() {
  try {
    if (fields.some(field => form[field])) sessionStorage.setItem(draft, JSON.stringify(form))
    else sessionStorage.removeItem(draft)
  } catch { /* storage may be blocked */ }
}
onMounted(() => {
  ready.value = true
  findDraft()
  Object.assign(form, early)
  // A question from the homepage comes below what is there already.
  const asked = handover.value, text = form.message.trimEnd()
  if (!text.includes(asked)) form.message = (text ? text + '\n\n' + asked : asked).slice(0, contactLimits.message)
  handover.value = ''
  watch(form, keepDraft, { immediate: true })
})

function validateField(field: ContactField) {
  errors[field] = contactError(field, form[field])
}

/** Pressing Send checks every field anyway. An error appearing now would move the button away from the finger. */
let pressed = -1000
function left(field: ContactField, event: FocusEvent) {
  if (event.timeStamp - pressed > 1000) validateField(field)
}

const hasErrors = computed(() => Object.values(errors).some(Boolean))

type Field = keyof typeof form
const required = ['name', 'email', 'message'] as const
const finished = computed(() => Object.fromEntries(fields.map(field =>
  [field, !!form[field].trim() && !contactError(field, form[field])])) as Record<Field, boolean>)
const done = computed(() => required.filter(field => finished.value[field]).length)

/** The 3D letter follows the form: a line per field, the pencil where the visitor writes. */
const rows = ['name', 'email', 'message', 'subject'] as const
const full = { name: 10, email: 20, message: 90, subject: 24 }
const letter: Letter = { written: [0, 0, 0, 0], wrong: [false, false, false, false], focus: -1, strokes: 0, refusals: 0, state: 'writing' }
const scene = ref<{ wake: () => void }>()
const paper = ref<HTMLFormElement>()
const refused = ref(false)
const receipt = ref('')
watch([form, errors, sending, sent], () => {
  letter.state = sent.value ? 'sent' : sending.value ? 'sending' : 'writing'
  letter.wrong = rows.map(field => !!errors[field])
  if (letter.state === 'writing') letter.written = rows.map(field => {
    const share = Math.min(1, form[field].trim().length / full[field])
    return finished.value[field] ? .5 + share / 2 : Math.min(.45, share)
  })
  scene.value?.wake()
})
function typed() {
  sent.value = false
  receipt.value = ''
  letter.strokes++
  scene.value?.wake()
}
function focused(event?: FocusEvent) {
  letter.focus = rows.indexOf((event?.target as HTMLInputElement | undefined)?.name as Field)
  scene.value?.wake()
}
const tip = computed(() => sent.value ? 'It is in my inbox' : sending.value ? 'Sealing your letter…'
  : done.value === 3 ? 'Ready to send' : done.value ? `${done.value} of 3 lines written` : 'Click the letter to start writing')
/** Picking the letter or the inbox leads to whatever is left to do. */
function writeNext() {
  if (sending.value) return
  const next = required.find(field => !finished.value[field])
  paper.value?.querySelector<HTMLElement>(next ? '#contact-' + next : '.send')?.focus()
}
function refuse() {
  refused.value = true
  letter.refusals++
  scene.value?.wake()
}

const { show: showToast } = useToast()
/** The message did not reach the server, or the server could not take it. */
const lost = ref(false)
/** The same message for the visitor's own email app. Some systems cut long links, so a long text only stays in the form. */
const ownMail = computed(() => {
  const link = `mailto:${info.value?.contactEmail}?subject=${encodeURIComponent(form.subject.trim() || 'Message from ' + form.name.trim())}`
  const full = link + '&body=' + encodeURIComponent(form.message.trim().replace(/\r?\n/g, '\r\n'))
  return full.length < 2000 ? full : link
})

async function submitForm() {
  if (sending.value || sent.value) return
  for (const field of fields) validateField(field)
  if (hasErrors.value) {
    refuse()
    await nextTick()
    document.querySelector<HTMLElement>('.contactform [aria-invalid=true]')?.focus()
    return
  }
  sending.value = true
  lost.value = false
  try {
    await $fetch('/api/contact', { method: 'POST', body: { ...form, website: trap.value }, timeout: 30_000 })
    sent.value = true
    receipt.value = `Thank you, ${form.name.trim()}. I will reply to ${form.email.trim()}.`
    form.name = ''
    form.email = ''
    form.subject = ''
    form.message = ''
    errors.name = ''
    errors.email = ''
    errors.subject = ''
    errors.message = ''
    closeKeyboard()
    reveal(paper.value?.querySelector('.receipt'))
  } catch (error) {
    refuse()
    const status = (error as { statusCode?: number }).statusCode
    lost.value = !status || status >= 500
    await nextTick()
    if (lost.value) reveal(paper.value?.querySelector('.lost'))
    else showToast(status === 429 ? 'Too many messages. Please wait a few minutes and try again.'
      : status === 413 ? 'This message is too long. Please shorten it and try again.'
      : 'The site did not accept this message. Please check every line and try again.', 'error')
  } finally {
    sending.value = false
  }
}
</script>

<style scoped>
.contact-page, .contact-page :deep(*) { box-sizing: border-box; }
.contact-page { background: var(--sky-connect); margin-top: -75px; padding: calc(75px + 48px) max(var(--gutter), (100% - 1440px) / 2 + var(--gutter)) clamp(48px, 6vw, 84px); display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr); gap: 32px clamp(28px, 5vw, 84px); align-items: start; overflow-wrap: anywhere; }
.contact-page > :only-child { grid-column: 1 / -1; }
h1 { font-size: min(clamp(2.2rem, 4.8vw, 4.2rem), 12vw); font-weight: 680; font-stretch: 122%; letter-spacing: -.022em; line-height: 1; margin: 0; }
p { font-size: 1.125rem; line-height: 1.58; color: #e6e5dd; margin: 20px 0 0; max-width: 48ch; }
ul { list-style: none; display: flex; flex-wrap: wrap; gap: 0 18px; margin: 16px 0 0; padding: 0; }
/* The same lines before and after the web font arrives. */
@media (max-width: 1340px) { li:has([href^='mailto:']) { flex-basis: 100%; } }
ul a { display: inline-flex; align-items: center; min-height: 44px; color: var(--paper); font-weight: 600; text-decoration: underline; text-decoration-color: var(--brand); text-decoration-thickness: 2px; text-underline-offset: 6px; }
ul a:hover { color: var(--brand-soft); }
.city { display: flex; align-items: center; min-height: 44px; }
.scene-view { width: 100%; max-width: 640px; aspect-ratio: 8 / 6.2; margin-top: 14px; }
.contactform { color-scheme: light; position: relative; overflow: clip; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px 16px; background: var(--paper); color: #14201e; border-radius: 18px; padding: clamp(20px, 3vw, 38px); }
.wide, .receipt { grid-column: 1 / -1; }
.trap { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
.filled { position: absolute; inset: 0 0 auto; height: 7px; background: linear-gradient(var(--brand-deep) 0 0) 0 / calc(var(--done) * 100%) 100% no-repeat #dfdcd0; }
.tick { flex: none; fill: none; stroke: #14664f; stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 1; stroke-dashoffset: 1; visibility: hidden; }
.tick.on { stroke-dashoffset: 0; visibility: visible; }
label { display: flex; align-items: center; gap: 8px; font-weight: 600; font-size: 1rem; margin-bottom: 7px; }
input, textarea { display: block; width: 100%; min-height: 50px; padding: 12px 14px; border: 1.5px solid #7b8782; border-radius: 9px; background: #fff; color: #14201e; font: inherit; font-size: 1.0625rem; line-height: 1.45; }
textarea { resize: vertical; max-height: 60vh; field-sizing: content; min-height: 168px; }
input:focus, textarea:focus { outline: 3px solid var(--brand-deep); outline-offset: 2px; border-color: #14201e; }
[aria-invalid=true] { border-color: #b3261e; }
.problem { display: block; margin-top: 6px; color: #a11d16; font-weight: 550; font-size: .9375rem; }
.lost { scroll-margin-bottom: 24px; grid-column: 1 / -1; margin: 0; max-width: none; padding: 14px 16px; border-radius: 9px; background: #fbe4e0; color: #7d1710; font-weight: 550; font-size: 1.0625rem; }
.lost a { color: inherit; font-weight: 650; text-underline-offset: 3px; }
.receipt { scroll-margin-bottom: 24px; margin: 0; max-width: none; color: #14201e; font-weight: 550; font-size: 1.0625rem; }
.receipt:empty { display: none; }
.arrived { grid-column: 1 / -1; display: none; margin: 0; max-width: none; padding: 14px 16px; border-radius: 9px; background: #d5efe4; color: #14201e; font-weight: 600; font-size: 1.0625rem; }
form.contactform p.arrived { scroll-margin-top: 96px; }
/* The default layout names the part in the address before the scripts arrive. Browsers alone do that late, or not at all once the visitor scrolls. */
.arrived:is(:target, .named) { display: block; }
.send { justify-self: start; grid-column: 1 / -1; display: inline-flex; align-items: center; justify-content: center; gap: 12px; min-height: 50px; padding: 0 22px; border: 2px solid var(--brand-line); border-radius: 8px; background: var(--brand); color: #1a0f07; font: inherit; font-weight: 650; font-size: 1.0625rem; cursor: pointer; }
.send:enabled:hover { background: var(--brand-light); }
.send:disabled { cursor: default; } .send.sent { background: #8edfc0; }
.send svg { fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
@media (max-width: 899px) { .contact-page { margin-top: -67px; padding-top: calc(67px + 26px); } }
/* Upright phones and tablets: the letter stays in sight and the form slides under it. */
@media (max-width: 599px), (max-width: 899px) and (min-height: 521px), (max-width: 1100px) and (max-aspect-ratio: 4/5) {
  .contact-page { display: flex; flex-direction: column; align-items: stretch; gap: 0; }
  .channels { display: contents; }
  .channels .scene-view { width: auto; max-width: none; aspect-ratio: auto; flex: none; height: 190px; height: clamp(168px, 23svh, 300px); margin: 10px calc(-1 * var(--gutter)) 0; background: var(--sky-connect); }
  .contactform { margin-top: 12px; }
  @media (min-height: 600px) {
    .channels .scene-view { position: sticky; top: 0; z-index: 3; border-bottom: 1px solid var(--rule); }
    .contactform :is(input, textarea, button):focus-visible, form.contactform p.arrived { scroll-margin-top: calc(clamp(168px, 23svh, 300px) + 48px); }
  }
}
@media (min-width: 600px) and (max-height: 520px) {
  .contact-page { gap: 16px 28px; padding-top: calc(67px + 14px); }
  /* Sideways phones: the letter stays beside the form. */
  .channels { position: sticky; top: 10px; display: grid; grid-template-rows: auto calc(46svh + 4px); }
  .channels .scene-view { grid-row: 2; aspect-ratio: auto; height: 46svh; margin-top: 4px; }
  .channels > p { grid-row: 3; } .channels > ul { grid-row: 4; }
  h1 { font-size: 2rem; } .channels > p { margin-top: 10px; font-size: 1rem; }
}
@media (max-width: 600px) { .contactform { grid-template-columns: minmax(0, 1fr); padding-top: 28px; } .send { width: 100%; } }
@media (prefers-reduced-motion: no-preference) {
  .send, input, textarea { transition: background-color .2s, border-color .2s; }
  .filled { transition: background-size .5s var(--motion); }
  .tick.on { transition: stroke-dashoffset .35s .05s ease-out; }
  .send svg { transition: translate .2s var(--motion); }
  .send:enabled:hover svg { translate: 4px 0; }
  .send.sending svg { animation: leave .8s ease-in infinite; }
  .send.sent svg { animation: arrive .45s var(--motion); }
  .receipt:not(:empty) { animation: arrive .45s var(--motion); }
  .refused { animation: refuse .42s ease-out; }
  .delivered { animation: hand-over .7s var(--motion); }
  @media (scripting: enabled) {
    h1, .channels > p, ul { animation: come-in .6s var(--motion) backwards; }
    .contactform:not(.refused, .delivered) { animation: come-up .7s var(--motion) backwards; }
    /* The page opens at the line of thanks. A moving form would end up elsewhere. */
    .contactform:has(.named) { animation: none; }
  }
  @keyframes come-in { from { translate: -28px 0; } }
  @keyframes come-up { from { translate: 0 44px; rotate: 1.2deg; } }
  @keyframes arrive { from { scale: .8; translate: 0 6px; } }
  @keyframes leave { from { translate: -8px 0; opacity: 0; } 50% { opacity: 1; } to { translate: 12px 0; opacity: 0; } }
  @keyframes refuse { 20%, 60% { translate: -7px 0; } 40%, 80% { translate: 7px 0; } }
  @keyframes hand-over { 35% { translate: 0 -14px; rotate: -.8deg; } }
}
</style>
