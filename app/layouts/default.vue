<template>
  <div class="public-site" :style="{ '--brand': site.theme.accent, '--page': site.theme.background }">
    <a class="skip-link" href="#main">Skip to content</a>
    <AppHeader />
    <main id="main" tabindex="-1">
      <slot />
    </main>
    <AppFooter />
    <AppScrollTop />
    <AppToast />
  </div>
</template>

<script setup lang="ts">
import { defaultHome, type Homepage } from '#shared/home'
import { siteContentKey } from '~/composables/useSiteLayout'
const { data: published } = await useFetch<Homepage>('/api/content/home', {key:'published-home'})
const site = computed(() => published.value ?? defaultHome())
provide(siteContentKey, site)
useHead({ meta: [{ name: 'theme-color', content: () => site.value.theme.background }] })
</script>

<style>
@font-face {
  font-family: 'DK Archivo';
  src: url('/fonts/archivo/archivo-latin.woff2') format('woff2');
  font-weight: 400 750;
  font-stretch: 100% 125%;
  font-display: swap;
}
/* Common system fonts scaled to Archivo's widths, so text wraps the same before the font arrives. */
@font-face { font-family: 'DK Arial'; src: local('Arial'), local('Helvetica'), local('Liberation Sans'); font-weight: 400 599; font-stretch: 100%; size-adjust: 98.9%; }
@font-face { font-family: 'DK Arial'; src: local('Arial Bold'), local('Arial-BoldMT'), local('Helvetica Bold'), local('Liberation Sans Bold'); font-weight: 600 750; font-stretch: 100% 111%; size-adjust: 95.3%; }
@font-face { font-family: 'DK Arial'; src: local('Arial Bold'), local('Arial-BoldMT'), local('Helvetica Bold'), local('Liberation Sans Bold'); font-weight: 600 750; font-stretch: 112% 125%; size-adjust: 119.6%; }
@font-face { font-family: 'DK Roboto'; src: local('Roboto'); font-weight: 400 599; font-stretch: 100%; size-adjust: 99.2%; }
@font-face { font-family: 'DK Roboto'; src: local('Roboto Bold'), local('Roboto-Bold'); font-weight: 600 750; font-stretch: 100% 111%; size-adjust: 102.7%; }
@font-face { font-family: 'DK Roboto'; src: local('Roboto Bold'), local('Roboto-Bold'); font-weight: 600 750; font-stretch: 112% 125%; size-adjust: 128.8%; }
.public-site {
  font-family: 'DK Archivo', 'DK Arial', 'DK Roboto', 'Arial', sans-serif;
  --brand-light: color-mix(in srgb, var(--brand), #fff 22%);
  --brand-deep: color-mix(in srgb, var(--brand), #000 22%);
  --paper: #fbf9f5;
  --rule: #394442;
  --measure: 1104px;
  --gutter: clamp(20px, 4.5vw, 80px);
  min-height: 100svh;
  background: var(--page);
  color: var(--paper);
}
.public-site .masthead.site-width { width: auto; max-width: calc(1440px - 2 * var(--gutter)); margin-inline: max(var(--gutter), (100% - 1440px) / 2 + var(--gutter)); }
.public-site .site-width {
  width: min(var(--measure), 100% - 2 * var(--gutter));
  margin-inline: auto;
}
.public-site :is(a, button, summary):focus-visible {
  outline: 3px solid var(--brand);
  outline-offset: 4px;
}
.public-site .skip-link { position: fixed; z-index: 100; inset: 12px auto auto 12px; background: var(--paper); color: #111; padding: 12px 20px; clip-path: inset(50%); }
.public-site .skip-link:focus { clip-path: none; }
.public-site main:focus { outline: none; }
.public-site :is(input, textarea, summary, button, [id]):focus-visible { scroll-margin-block: 24px 112px; }
.public-site { --motion: cubic-bezier(.2,.72,.24,1); }
@media (max-width: 960px) {
  html:has(.public-site) { scroll-padding-bottom: 108px; }
  /* Room for the fixed bottom navigation. */
  .public-site { padding-bottom: calc(92px + env(safe-area-inset-bottom)); }
}
</style>
