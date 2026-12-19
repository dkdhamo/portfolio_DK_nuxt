<template>
  <header class="masthead site-width" @keydown.esc="closeMenu(true)" @focusout="onFocusOut">
    <NuxtLink prefetch-on="interaction" class="wordmark" to="/" aria-label="DK home" @click="closeMenu()">
      <svg width="56" height="32" viewBox="0 0 56 32" aria-hidden="true">
        <path fill="currentColor" fill-rule="evenodd" d="M2 3h11a13 13 0 0 1 0 26H2zM8 9v14h5a7 7 0 0 0 0-14zM28 3h6v11L45 3h8L40 16l13 13h-9L34 18v11h-6z" />
        <path fill="var(--brand)" d="M45 3h8L40 16h-8z" />
      </svg>
    </NuxtLink>
    <a class="quick-resume" :href="resumeUrl(profile?.info?.cvUrl)" target="_blank" rel="noopener">Resume ↗</a>
    <nav ref="navigation" aria-label="Main navigation">
      <button
        ref="toggle"
        class="menu-button"
        type="button"
        aria-controls="main-links"
        :aria-expanded="open"
        :aria-label="open ? 'Close menu' : 'Open menu'"
        @click="open = !open"
      >
        <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path :d="open ? 'M5 5L19 19M19 5L5 19' : 'M2 5H22M2 12H22M2 19H22'" />
        </svg>
      </button>
      <ul id="main-links" :class="{ expanded: open }">
        <li v-for="item in links" :key="item.to">
          <NuxtLink
            prefetch-on="interaction"
            :to="item.to"
            class="nav-item-link"
            :class="{ current: route.path === item.to || (item.to === '/portfolio' && route.path.startsWith('/portfolio/')) }"
            @click="closeMenu(route.path === item.to)"
          >{{ item.label }}</NuxtLink>
        </li>
        <li>
          <a class="resume-link" :href="resumeUrl(profile?.info?.cvUrl)" target="_blank" rel="noopener" @click="closeMenu(true)">
            Resume
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 2v15m-6-6 6 6 6-6M4 21h16" />
            </svg>
          </a>
        </li>
      </ul>
    </nav>
  </header>
</template>

<script setup lang="ts">
import { resumeUrl } from '#shared/resume'

const links = [
  { label: 'Home', to: '/' },
  { label: 'About', to: '/about' },
  { label: 'Portfolio', to: '/portfolio' },
  { label: 'Contact', to: '/contact' },
]
const route = useRoute()
const { data: profile } = await useFetch('/api/content/personal')
const open = ref(false)
const toggle = ref<HTMLButtonElement>()
const navigation = ref<HTMLElement>()

function closeMenu(restoreFocus = false) {
  if (!open.value) return
  open.value = false
  if (restoreFocus) toggle.value?.focus()
}

function onFocusOut(event: FocusEvent) {
  if (event.relatedTarget instanceof Node && !navigation.value?.contains(event.relatedTarget)) closeMenu()
}

function outside(event: PointerEvent) {
  if (event.target instanceof Node && !navigation.value?.contains(event.target)) closeMenu()
}

watch(() => route.fullPath, () => {
  closeMenu()
  if (!route.hash) document.getElementById('main')?.focus({ preventScroll: true })
}, { flush: 'post' })
onMounted(() => document.addEventListener('pointerdown', outside))
onUnmounted(() => document.removeEventListener('pointerdown', outside))
</script>

<style scoped>
.masthead, ul, .resume-link, .nav-item-link {
  display: flex;
  align-items: center;
}
.masthead {
  position: relative;
  z-index: 20;
  justify-content: space-between;
  min-height: 74px; border-bottom: 1px solid var(--rule);
}
a { color: inherit; text-decoration: none; }
.wordmark { display: inline-flex; align-items: center; min-height: 44px; }
.resume-link svg { color: var(--brand); }
ul { list-style: none; margin: 0; padding: 0; gap: clamp(22px, 3.6vw, 62px); }
.nav-item-link, .resume-link { min-height: 44px; font-size: .9375rem; }
.nav-item-link { position: relative; width: fit-content; }
.nav-item-link::after {
  content: '';
  position: absolute;
  inset: auto 0 2px;
  height: 2px;
  background: var(--brand);
  transform-origin: left;
  transform: scaleX(0);
  transition: transform .18s ease;
}
.nav-item-link:is(.current, :hover, :focus-visible)::after { transform: scaleX(1); }
.resume-link {
  justify-content: center;
  gap: 10px;
  padding: 0 19px;
  border: 1.5px solid var(--brand);
  border-radius: 4px;
  font-weight: 600;
  transition: background .18s ease;
}
.resume-link:hover { background: #ff812d1a; }
.menu-button, .quick-resume { display: none; }
@media (max-width: 760px) {
  .masthead { flex-wrap: wrap; min-height: 68px; }
  nav { width: 100%; }
  ul { flex-wrap: wrap; gap: 4px 20px; }
  .resume-link { font-size: .95rem; }
}
@media (max-width: 760px) and (scripting: enabled) {
  .quick-resume { display: flex; align-items: center; min-height: 44px; margin-left: auto; margin-right: 18px; font-size: .94rem; color: var(--brand); }
  li:has(.resume-link) { display: none; }
  nav { width: auto; }
  .menu-button {
    display: grid;
    place-items: center;
    color: inherit;
    background: transparent;
    border: 0;
    width: 46px;
    height: 46px;
    margin-right: 0;
    cursor: pointer;
  }
  ul {
    display: none;
    position: absolute;
    top: 100%;
    inset-inline: 0;
    background: #1a1a1a;
    padding: 12px 22px 22px;
    border: 1px solid var(--rule);
    border-radius: 12px;
    box-shadow: 0 18px 48px #0009;
    max-height: calc(100dvh - 86px);
    overflow-y: auto;
  }
  .expanded { display: block; }
  .nav-item-link { min-height: 49px; }
  .resume-link { margin-top: 14px; }
}
@media (prefers-reduced-motion: no-preference) {
  .menu-button svg { transition: transform .22s var(--motion); }
  .menu-button[aria-expanded=true] svg { transform: rotate(90deg); }
  .expanded { animation: open-menu .26s var(--motion); }
  @keyframes open-menu { from { clip-path: inset(0 0 95%); } to { clip-path: inset(0); } }
}
</style>
