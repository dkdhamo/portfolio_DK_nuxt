<template>
  <NuxtLayout name="default">
    <section class="lost">
      <div class="words">
        <h1>{{ missing ? 'This request has nowhere to go' : 'Something broke on the way' }}</h1>
        <p v-if="missing">There is no page at <code>{{ path }}</code>. It may have moved, or the link has a typo.</p>
        <p v-else-if="offline">Your device has no connection to the internet right now. This page opens by itself when it is back.</p>
        <p v-else>The server could not answer. Try again in a moment.</p>
        <nav aria-label="Where to go next">
          <a v-if="!missing" class="main" :href="path">Try again</a>
          <a :class="{ main: missing }" href="/">Start page</a><a href="/portfolio">Projects</a><a href="/about">About</a><a href="/contact">Contact</a>
        </nav>
        <small v-if="!offline">Status {{ error?.statusCode || 500 }}</small>
      </div>
      <StillPicture name="scene-lost" :width="640" :height="480" eager />
    </section>
  </NuxtLayout>
</template>

<script setup lang="ts">
// Plain links load the next page from scratch, which also works when the app itself is what failed.
const props = defineProps<{ error: { statusCode?: number; url?: string } | null }>()
const missing = computed(() => props.error?.statusCode === 404)
const offline = import.meta.client && !navigator.onLine
if (offline) addEventListener('online', () => location.assign(path), { once: true })
// The server renders this page at an internal address, so the requested one comes from the error.
const path = (props.error?.url || useRequestURL().pathname).split('?')[0]!
useHead({ title: () => missing.value ? 'Page not found | Dhamodhara Kannan (DK)' : 'Temporarily unavailable | Dhamodhara Kannan (DK)', meta: [{ name: 'robots', content: 'noindex' }] })
</script>

<style scoped>
.lost { box-sizing: border-box; background: var(--sky-workers); margin-top: -75px; min-height: min(100svh, 860px); padding: 110px max(var(--gutter), (100% - 1440px) / 2 + var(--gutter)) 60px; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 20px clamp(24px, 4vw, 60px); align-items: center; overflow-wrap: anywhere; }
h1 { font-size: clamp(2.1rem, 4.6vw, 4rem); font-weight: 680; font-stretch: 122%; letter-spacing: -.022em; line-height: 1.02; margin: 0; text-wrap: balance; }
p { font-size: 1.125rem; line-height: 1.58; color: #ece6ee; margin: 20px 0 0; max-width: 46ch; }
code { font: inherit; font-weight: 650; color: #fff; }
nav { display: flex; flex-wrap: wrap; gap: 10px; margin: 26px 0 20px; }
nav a { display: inline-flex; align-items: center; min-height: 48px; padding: 0 18px; border-radius: 7px; border: 1.5px solid #ffffff73; color: var(--paper); font-weight: 650; text-decoration: none; }
nav a:hover { border-color: var(--paper); background: #ffffff14; }
nav .main { background: var(--brand); border-color: var(--brand); color: #1a0f07; }
nav .main:hover { background: var(--brand-light); }
small { font-size: .9375rem; color: #ece6ee; }
.still { width: 100%; aspect-ratio: 4 / 3; }
@media (max-width: 899px) { .lost { margin-top: -67px; grid-template-columns: minmax(0, 1fr); align-content: start; padding-top: 80px; } }
/* The picture stands above the words, but comes after them in the page. Its place is free from the start, so the words do not jump when it arrives. */
@media screen and (max-width: 599px), screen and (max-width: 899px) and (min-height: 521px) {
  .lost::before { content: ''; aspect-ratio: 4 / 3; }
  .lost::before, .still { grid-area: 1 / 1; width: 100%; max-width: 420px; }
  .words { grid-area: 2 / 1; }
}
/* A phone held sideways shows the picture beside the words, not instead of them. */
@media (min-width: 600px) and (max-width: 899px) and (max-height: 520px) { .lost { grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); align-content: center; padding-bottom: 24px; } h1 { font-size: 1.9rem; } p { margin-top: 10px; font-size: 1rem; line-height: 1.5; } nav { margin: 16px 0 12px; } }
</style>
