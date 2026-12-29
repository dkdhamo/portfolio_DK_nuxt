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
import { markTile } from '#shared/mark'
import { siteContentKey } from '~/composables/useSiteLayout'
// The header and the footer need the profile. Every page can rely on both, see needs().
const [{ data: published }] = await Promise.all([
  useFetch<Homepage>('/api/content/home', piece('published-home')),
  useFetch('/api/content/personal', piece('personal')),
])
const site = computed(() => published.value ?? defaultHome())
provide(siteContentKey, site)
const colours = computed(() => themeVars(site.value.theme))
/** The browser tab icon in the accent colour. */
const icon = computed(() => 'data:image/svg+xml,' + encodeURIComponent(markTile(site.value.theme)))
useHead({
  htmlAttrs: { style: () => Object.entries(colours.value).map(([name, value]) => name + ':' + value).join(';') },
  // The pages are dark, so the browser's own parts are too: the scroll bar and the empty window before the page arrives.
  meta: [{ name: 'theme-color', content: () => site.value.theme.background }, { name: 'color-scheme', content: 'dark' }],
  link: [{ key: 'tab-icon', rel: 'icon', type: 'image/svg+xml', href: icon }],
})
// On a slow connection the scripts arrive long after the text. Until then, these lines take care of the visitor:
// - The page goes to the part named in the address as soon as its text is there. Browsers alone wait for the scripts. Whoever scrolls on stays there.
//   A page that was open before (reload, Back, a rest in the background) returns to its old place instead. For that, its address loses the part.
// - The last button pressed is kept until plugins/early.client.ts can press it. Vue marks the events that it has answered with "_vts".
if (import.meta.server) useHead({ script: [
  { key: 'early', tagPosition: 'head', innerHTML: "{const w=window,free=()=>{if(w.part)history.replaceState(history.state,'',location.pathname+location.search)};w.part=location.hash.slice(1);if(history.state){free();w.part=''}"
    + "for(const n of['wheel','touchmove','mousedown','keydown'])addEventListener(n,()=>{if(w.acted==null){w.acted=1;free()}},{once:!0,passive:!0});"
    + "for(const n of['click','submit'])addEventListener(n,e=>{if(w.acted===0)return;w.pressed?.classList.remove('waiting');const b=!e._vts&&(e.submitter||e.target.closest?.('button[type=button]'));w.pressed=b&&b.form?.method!='post'?b:null;w.pressed?.classList.add('waiting')})}" },
  { key: 'part', tagPosition: 'bodyClose', innerHTML: "{const e=window.part&&document.getElementById(part);if(e){e.classList.add('named');window.acted||e.scrollIntoView()}}" },
] })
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
  --paper: #fbf9f5;
  /* Behind labels and bars. */
  --shade: rgb(var(--shade-rgb));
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
/* On a tall screen a short page still reaches the bottom, so the footer does not float in the middle. */
@media screen and (min-width: 900px) {
  .public-site { display: flex; flex-direction: column; }
  .public-site > main { flex: 1 0 auto; }
  .public-site > main:has(> .contact-page, > .lost) { display: grid; grid-template-columns: minmax(0, 1fr); }
}
.public-site :is(a, button, summary):focus-visible {
  outline: 3px solid var(--brand);
  outline-offset: 4px;
}
.public-site .skip-link { position: fixed; z-index: 100; inset: 12px auto auto 12px; background: var(--paper); color: #111; padding: 12px 20px; clip-path: inset(50%); }
.public-site .skip-link:focus { clip-path: none; }
.public-site main:focus { outline: none; }
/* Pressed before the scripts have arrived. */
.public-site .waiting { opacity: .6; cursor: progress; }
.public-site :is(input, textarea, summary, button, [id]:where(:not(.stop))):focus-visible { scroll-margin-block: 24px 112px; }
.public-site { --motion: cubic-bezier(.2,.72,.24,1); }
.by-touch { display: none; }
@media (pointer: coarse) {
  .by-mouse { display: none; } .by-touch { display: inline; }
  /* A finger hides what it presses, so the control itself answers. */
  .public-site :is(button, .main, .moves a, .pf-card, .cs-next__link):not(:disabled):active { scale: .97; transition: scale .08s; }
}
@media (max-width: 599px), (max-width: 899px) and (min-height: 521px), (max-width: 1100px) and (max-aspect-ratio: 4/5) {
  html:has(.public-site) { scroll-padding-bottom: 108px; }
  /* Room for the fixed bottom navigation. */
  .public-site { padding-bottom: calc(92px + env(safe-area-inset-bottom)); }
}
@media (max-width: 599px) and (max-height: 520px) { html:has(.public-site) { scroll-padding-bottom: 60px; } }
/* Windows high contrast replaces all colours. Lines then show what is a field or a button, and the system's own colours what is chosen. */
@media (forced-colors: active) {
  .public-site :is(button, input, textarea, select, .main, .moves a, .request div, .contactform, .answer, .walk, .trace, .tags span, .lab, .receipt:not(:empty)) { border: 1px solid; }
  .public-site .request input { border: 0; }
  .public-site :is(button:disabled) { color: GrayText; border-color: GrayText; }
  /* The site's own rules for these are more exact, so these need the last word. */
  .public-site :is([aria-pressed=true], [aria-current]:not([aria-current=false], .wordmark), .nav-item-link.current, .here a) { forced-color-adjust: none; background: Highlight !important; color: HighlightText !important; border-color: Highlight !important; }
  .public-site :is(.here a, [aria-current]:not(.wordmark), [aria-pressed=true]) :is(small, span, b, em) { color: inherit !important; }
  .public-site :is(.playback i, .filled, .ticks .here, .spent i) { forced-color-adjust: none; background-color: Highlight; }
}
</style>
