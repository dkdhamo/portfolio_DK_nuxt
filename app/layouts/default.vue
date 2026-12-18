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
  --brand: #ff812d;
  --paper: #fbf9f5;
  --rule: #474747;
  --measure: 1272px;
  --gutter: clamp(20px, 4.5vw, 80px);
  min-height: 100svh;
  background: #111;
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
</style>
