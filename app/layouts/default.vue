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
usePortfolioMotion()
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
.public-site {
  font-family: 'DK Archivo', 'Arial', sans-serif;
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
.public-site .skip-link {
  position: fixed;
  z-index: 100;
  inset: 12px auto auto 12px;
  background: var(--paper);
  color: #111;
  padding: 12px 20px;
  clip-path: inset(50%);
}
.public-site .skip-link:focus {
  clip-path: none;
}
.public-site main:focus { outline: none; }
@media (prefers-reduced-motion: no-preference) {
  .public-site { --motion: cubic-bezier(.2,.72,.24,1); }
  .public-site :is(.actions a, .resume-link, .menu-button, .btn, .work nav a, .tools button) {
    transition: translate .18s var(--motion), background-color .18s, color .18s, border-color .18s;
  }
  .public-site :is(.actions a, .resume-link, .menu-button, .work nav a, .tools button, .btn):active { translate: 0 2px; }
  .public-site :is(.resume-link, .tools button, .social a) svg { transition: translate .24s var(--motion); }
  .public-site .resume-link:is(:hover,:focus-visible) svg { animation: retrieval-download .48s var(--motion); }
  @keyframes retrieval-download { 42% { translate: 0 4px; } 65% { translate: 0 -2px; } }
  .public-site .social a:hover svg { translate: 0 -2px; }
  .public-site .contactform .form-control { transition: border-color .2s, background .2s; }
  .public-site .contactform .field-error { animation: mark-error .32s var(--motion); }
  @keyframes mark-error { from { color: #fff; } }
  .public-site .study .outcome { animation: outcome-stroke .65s var(--motion); }
  @keyframes outcome-stroke { from { border-left-color: transparent; } }
  .public-site .work nav a.chosen { animation: select-category .29s var(--motion); }
  @keyframes select-category { from { box-shadow: inset 0 -4px #ffdea1; } }
  .public-site .picks a span { display:inline-block; transition: translate .26s var(--motion); }
  .public-site .picks a:is(:hover,:focus-visible) span { translate: 5px; }
  @supports (animation-timeline: view()) {
    .public-site .background ol li:not(:last-child)::before {
      background: linear-gradient(var(--brand),var(--brand)) no-repeat;
      width: 1px;
      border: none;
      background-color: var(--rule);
      animation: career-progress linear both;
      animation-timeline: view();
      animation-range: entry 0% cover 56%;
    }
    @keyframes career-progress { from { background-size: 100% 0%; } to { background-size: 100% 100%; } }
  }
  .public-site .read { transition: translate .23s ease; }
  .public-site .pf-card:is(:hover, :focus-visible) .read { translate: 5px; }
  .public-site .study-cover img { transition: transform .42s ease; }
  .public-site .pf-card:is(:hover, :focus-visible) img { transform: scale(1.035); }
  .public-site .page-fade-enter-active { transition: opacity .16s ease-out, transform .22s var(--motion); }
  .public-site .page-fade-enter-from { transform: translateY(2px); }
  .public-site .page-fade-leave-active { transition: opacity .09s ease-in; }
  .public-site .pf-card .flow svg { transition: border-color .18s ease, transform .18s ease; }
  .public-site .pf-card:is(:hover, :focus-visible) .flow svg {
    border-color: var(--brand);
    transform: translateY(-3px);
  }
  .public-site .pf-card .flow li:nth-child(2) svg { transition-delay: .04s; }
  .public-site .pf-card .flow li:nth-child(3) svg { transition-delay: .08s; }
}
@media (max-width: 960px) {
  body:has(.public-site) .toast-stack { bottom: calc(96px + env(safe-area-inset-bottom)); right: 12px; max-width: calc(100% - 24px); }
  html:has(.public-site) { scroll-padding-bottom: 108px; }
  .public-site { position: relative; padding-bottom: calc(142px + env(safe-area-inset-bottom)); }
  .public-site .scroll-top-btn { position: absolute; bottom: calc(94px + env(safe-area-inset-bottom)); right: 16px; }
}
.public-site .about-meta svg { margin-right: 7px; color: var(--accent); }
@media (min-width: 992px) {
  .public-site .btn.btn-download::before { content: '↓'; font-family: system-ui, sans-serif; }
  .public-site .btn.btn-contact::before { content: '↗'; font-family: system-ui, sans-serif; }
}
.public-site .container, .public-site .site-footer__inner {
  width: min(var(--measure), 100% - 2 * var(--gutter));
  max-width: none;
  margin-inline: auto;
  padding-inline: 0;
}
.public-site .title-section { padding: 40px var(--gutter) 32px; text-align: left !important; max-width: calc(var(--measure) + 2 * var(--gutter)); margin: auto; }
.public-site .title-section h1 { line-height: 1.18; font-size: clamp(1.9rem, 3.8vw, 2.65rem); letter-spacing: -.04em; text-transform: none; font-weight: 600; }
.public-site .custom-title { font-size: 1.35rem; text-transform: none !important; text-align: left !important; }
.public-site hr.separator { margin: 38px auto; max-width: none; border-color: var(--rule); }
.public-site .btn { font-size: .9375rem; letter-spacing: 0; text-transform: none; border-radius: 4px; }
.public-site .contactform .field-label { font-size: .875rem; margin-bottom: 6px; }
.public-site .contactform :is(input, textarea).form-control { border-radius: 4px; border: 1px solid #697976; background: #181f1e; font-size: 1rem; }
.public-site .contactform :is(input, textarea).form-control:focus { border-color: var(--brand); outline: 1px solid var(--brand); }
.public-site .site-footer__inner { color: #c3cdc9; }
.public-site .site-footer { background: color-mix(in srgb, var(--page), #000 22%); font-size: .875rem; }
.public-site .skill-tag { border-radius: 3px; }
@media (prefers-reduced-motion: reduce) {
  .public-site *, .public-site *::before, .public-site *::after {
    animation: none !important;
    transition: none !important;
    scroll-behavior: auto !important;
  }
}
@media (prefers-reduced-motion: no-preference) {
  .public-site :is(.actions a, .btn, .resume-link, .tools button, .query button, .social a) {
    transition: translate .2s ease, scale .18s ease, background-color .23s, box-shadow .23s, border-color .2s;
  }
  @media (hover: hover) {
    .public-site :is(.actions a, .btn, .resume-link, .tools button, .query button, .social a):hover {
      translate: 0 -2px; box-shadow: 0 6px 16px #0003;
    }
  }
  .public-site :is(button, .actions a, .resume-link, .social a):active { scale: .97; }
}

.public-site :is(input, textarea, select, summary, button, [id]):focus-visible { scroll-margin-block: 24px 112px; }
.public-site :is(select, input[type=radio]):focus-visible { outline: 3px solid var(--brand); outline-offset: 4px; }
@media (prefers-reduced-motion: no-preference) {
  html:has(.public-site :target) { scroll-behavior: smooth; }
  .public-site .intro .tools li, .public-site .actions a { animation: intro-arrival .46s var(--motion) backwards; }
  .public-site .intro .tools li:nth-child(2) { animation-delay:50ms; }
  .public-site .intro .tools li:nth-child(n+3) { animation-delay:95ms; }
  .public-site .actions a { animation-delay:120ms; }
  .public-site .actions a + a { animation-delay:170ms; }
  @keyframes intro-arrival { from { opacity:.7; translate:0 6px; } }
  .public-site :is(.actions a,.tour,.send,.next,.query button,.btn-download) {
    background-image: linear-gradient(108deg,transparent 39%,#fff4 49%,transparent 59%);
    background-size: 300% 100%;
    background-repeat: no-repeat;
    background-position: 100% 0;
  }
  .public-site :is(.actions a,.tour,.send,.next,.query button,.btn-download):is(:hover,:focus-visible):not(:disabled) {
    animation: dk-glint .64s var(--motion) both;
  }
  .public-site :is(button,.nav-item-link,.actions a,.work nav a,summary) { -webkit-tap-highlight-color: #ffffff22; }
  .public-site :is(.controls button,.advance button,.build-demo select,.steps label,.stages button,.social a,.work nav a) {
    transition: scale .18s var(--motion), background-color .2s, border-color .2s, color .2s, translate .22s var(--motion);
  }
  .public-site :is(.steps label,.work nav a):active { scale: .94; }
  .public-site :is(.connect a,.cs-back,.picks a) {
    background-image: linear-gradient(var(--brand),var(--brand));
    background-size: 0 2px;
    background-repeat: no-repeat;
    background-position: left bottom;
    transition: background-size .32s var(--motion), color .22s;
  }
  .public-site :is(.connect a,.cs-back,.picks a):is(:hover,:focus-visible) { background-size:100% 2px; }
  .public-site details[open] > :is(p,ol,code,div),
  .public-site :is(.readout .event,.answer-change,.example,.evidence,.rank li) {
    animation: dk-update .36s var(--motion) both;
  }
  .public-site .rank li:nth-child(2) { animation-delay: 55ms; }
  .public-site .rank li:nth-child(3) { animation-delay: 110ms; }
  .public-site .work .pf-card { transition: background-color .26s, border-color .26s; }
  .public-site .work .pf-card:is(:focus-visible,:hover) { background-color: #172321; border-color: #64847c; }
  .public-site .copy h1 span { display:inline-block; animation: dk-sign .56s .08s var(--motion) both; }
  @keyframes dk-glint { to { background-position:0% 0; } }
  @keyframes dk-update { from { opacity:.48; translate:0 7px; } }
  @keyframes dk-sign { from { translate:0 5px; color:#ffd1ae; } }
}
@media (prefers-reduced-motion: reduce) {
  html:has(.public-site) { scroll-behavior:auto !important; }
}
</style>
