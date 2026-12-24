<template>
  <div class="public-site" :style="colours">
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
const colours = computed(() => themeVars(site.value.theme))
/** The browser tab icon in the accent colour. */
const icon = computed(() => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 56 56"><rect width="56" height="56" rx="13" fill="${site.value.theme.background}"/><g transform="translate(4.5 12)"><path fill="#fffaf2" fill-rule="evenodd" d="M1 3h12a13 13 0 0 1 0 26H1V12h6v11h6a7 7 0 0 0 0-14H1zM24 3h6v10l16 16h-9L24 16Z"/><path fill="${site.value.theme.accent}" d="M24 16 37 3h9L30 19v10h-6z"/></g></svg>`))
useHead({
  htmlAttrs: { style: () => Object.entries(colours.value).map(([name, value]) => name + ':' + value).join(';') },
  meta: [{ name: 'theme-color', content: () => site.value.theme.background }],
  link: [{ key: 'tab-icon', rel: 'icon', type: 'image/svg+xml', href: icon }],
})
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
  --rule: color-mix(in srgb, var(--page), #fff 21%);
  /* Behind labels, bars and the bottom navigation. */
  --shade: color-mix(in srgb, var(--page), #000 22%);
  --raised: color-mix(in srgb, var(--page), #fff 5%);
  /* Text links under the pointer. */
  --brand-soft: color-mix(in srgb, var(--brand), #fff 52%);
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
.by-touch { display: none; }
@media (pointer: coarse) {
  .by-mouse { display: none; } .by-touch { display: inline; }
  /* A finger hides what it presses, so the control itself answers. */
  .public-site :is(button, .main, .moves a, .pf-card, .cs-next__link):not(:disabled):active { scale: .97; transition: scale .08s; }
}
@media (max-width: 899px) and (min-height: 521px), (max-width: 1100px) and (max-aspect-ratio: 4/5) {
  html:has(.public-site) { scroll-padding-bottom: 108px; }
  /* Room for the fixed bottom navigation. */
  .public-site { padding-bottom: calc(92px + env(safe-area-inset-bottom)); }
}
</style>
