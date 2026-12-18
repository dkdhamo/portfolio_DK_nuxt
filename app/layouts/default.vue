<template>
  <div class="public-site">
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

<style>
.public-site {
  --brand: #ff914e;
  --paper: #fbf9f5;
  --rule: #394442;
  --measure: 1104px;
  --gutter: clamp(20px, 4.5vw, 80px);
  min-height: 100svh;
  background: #101515;
  color: var(--paper);
}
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
  .public-site :is(.actions a, .resume-link, .menu-button):active { translate: 0 2px; }
  .public-site .read { transition: translate .23s ease; }
  .public-site .pf-card:is(:hover, :focus-visible) .read { translate: 5px; }
  .public-site .study-cover img { transition: transform .42s ease; }
  .public-site .pf-card:is(:hover, :focus-visible) img { transform: scale(1.035); }
  .public-site .page-fade-enter-active { transition: opacity .16s ease-out, transform .16s ease-out; }
  .public-site .page-fade-enter-from { transform: translateY(5px); }
  .public-site .page-fade-leave-active { transition: opacity .09s ease-in; }
  .public-site .pf-card .flow svg { transition: border-color .18s ease, transform .18s ease; }
  .public-site .pf-card:is(:hover, :focus-visible) .flow svg {
    border-color: var(--brand);
    transform: translateY(-3px);
  }
  .public-site .pf-card .flow li:nth-child(2) svg { transition-delay: .04s; }
  .public-site .pf-card .flow li:nth-child(3) svg { transition-delay: .08s; }
}
@media (max-width: 760px) {
  .public-site { position: relative; padding-bottom: 56px; }
  .public-site .scroll-top-btn { position: absolute; bottom: 14px; right: 16px; }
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
.public-site .site-footer { background: #101515; font-size: .875rem; }
.public-site .skill-tag { border-radius: 3px; }
@media (prefers-reduced-motion: reduce) {
  .public-site *, .public-site *::before, .public-site *::after {
    animation: none !important;
    transition: none !important;
    scroll-behavior: auto !important;
  }
}
</style>
