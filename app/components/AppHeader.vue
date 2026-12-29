<template>
  <header class="masthead site-width">
    <NuxtLink prefetch-on="interaction" class="wordmark" to="/" aria-label="DK home">
      <svg width="51" height="34" viewBox="0 0 48 32" aria-hidden="true">
        <path fill="currentColor" fill-rule="evenodd" :d="mark.letters"/>
        <path fill="var(--brand)" :d="mark.stroke"/>
      </svg>
    </NuxtLink>
    <a class="quick-resume" :href="resumeUrl(profile?.info?.cvUrl)" target="_blank" rel="noopener">Resume ↗</a>
    <nav aria-label="Main navigation">
      <ul id="main-links" :style="{ '--active': active }">
        <li v-for="(item, i) in links" :key="item.to">
          <NuxtLink prefetch-on="interaction" :to="item.to" class="nav-item-link"
            :class="{ current: active === i }">
            <svg class="glyph" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
              <path :d="item.icon" />
            </svg>
            {{ item.label }}
          </NuxtLink>
        </li>
        <li class="wide">
          <a class="resume-link" :href="resumeUrl(profile?.info?.cvUrl)" target="_blank" rel="noopener">
            Resume
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M6 18 18 6M8 6h10v10" />
            </svg>
          </a>
        </li>
      </ul>
    </nav>
  </header>
</template>

<script setup lang="ts">
import { mark } from '#shared/mark'
import { resumeUrl } from '#shared/resume'

const {blocks} = useSiteLayout()
const destinations = [
  { key: 'home', label: 'Home', to: '/', icon: 'M3 10l9-7 9 7v10h-6v-7H9v7H3z' },
  { key: 'about', label: 'About', to: '/about', icon: 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21v-2a8 5 0 0 1 16 0v2' },
  { key: 'portfolio', label: 'Projects', to: '/portfolio', icon: 'M3 7h18v13H3zM8 7V4h8v3M3 12l9 2 9-2M12 12v4' },
  { key: 'contact', label: 'Contact', to: '/contact', icon: 'M3 5h18v14H3zM3 6l9 7 9-7' },
]
const links = computed(() => blocks('navigation').map(key => destinations.find(item => item.key === key)!))
const route = useRoute()
/** The page on its way is marked at once, so a press shows right away, also on a slow line. */
const next = ref<string>()
const active = computed(() => {
  const path = next.value ?? route.path
  return links.value.findIndex(item => path === item.to || path.startsWith(item.to + '/'))
})
if (import.meta.client) {
  const stop = [useRouter().beforeEach(to => { next.value = to.path }), useNuxtApp().hook('page:loading:end', () => { next.value = undefined })]
  onBeforeUnmount(() => { for (const end of stop) end() })
}
const { data: profile } = await useFetch('/api/content/personal', piece('personal'))
/** A new page starts at its top, also for the keyboard. The project filter changes only the end of the address, so the focus stays there. */
watch(() => route.path, () => {
  if (!route.hash) document.getElementById('main')?.focus({ preventScroll: true })
}, { flush: 'post' })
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
.nav-item-link, .resume-link { min-height: 44px; font-size: min(.9375rem, 3vw); }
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
  border-radius: 7px;
  font-weight: 600;
  transition: background .18s ease;
}
.resume-link:hover { background: var(--brand-faint); }

.glyph, .quick-resume { display: none; }
.wordmark path:last-child, .resume-link svg { transition: transform .25s ease; }
.wordmark:hover path:last-child { transform: translate(2px,-1px); }
.resume-link:hover svg { transform: translate(2px, -2px); }
@media (max-width: 899px) { .masthead { min-height: 66px; } }
@media (max-width: 599px), (max-width: 899px) and (min-height: 521px), (max-width: 1100px) and (max-aspect-ratio: 4/5) {
  .quick-resume { display: flex; margin-left: auto; align-items: center; min-height: 44px; color: var(--brand); font-size: min(.9rem, 4.6vw); }
  nav {
    position: fixed; width: min(420px, calc(100% - 24px)); left: 50%; transform: translateX(-50%);
    bottom: calc(10px + env(safe-area-inset-bottom)); padding: 5px;
    background: var(--raised); border: 1px solid var(--rule); border-radius: 24px;
    box-shadow: 0 8px 32px #0007;
  }
  ul { position: relative; display: grid; grid-template-columns: repeat(4, 1fr); gap: 0; }
  /* By its name: browsers know the last entry only once the whole list has arrived, and until then it would open a second row. */
  .wide, .nav-item-link::after { display: none; }
  ul::before { content: ''; position: absolute; width: 25%; inset: 0 auto 0 0; border-radius: 18px;
    background: var(--brand); transform: translateX(calc(var(--active) * 100%)); transition: transform .28s var(--motion); }
  ul:not(:has(.current))::before { display: none; }
  .nav-item-link { width: 100%; padding: 7px 0; flex-direction: column; gap: 3px; font-size: min(.75rem, 5.6vw); line-height: 1.3; border-radius: 18px; }
  .nav-item-link.current { color: #101515; font-weight: 600; }
  .glyph { display: block; transition: transform .2s; }
  .nav-item-link:active .glyph { transform: scale(.88); }
  /* Away while someone writes. It returns a moment later, so it never appears under the finger that presses Send. */
  nav { transition: visibility 0s .4s; }
  :global(body:has(.contactform :is(input,textarea,button):focus) .masthead nav) { visibility: hidden; transition: none; }
}
/* Small windows, such as a split screen or strong zoom, get a thinner bar with names only. */
@media (max-width: 599px) and (max-height: 520px) {
  nav { bottom: 4px; padding: 3px; }
  .glyph { display: none; }
  .nav-item-link { min-height: 40px; justify-content: center; padding: 0; font-size: min(.8125rem, 5.6vw); }
}
@media (prefers-reduced-motion: no-preference) and (max-width: 599px), (prefers-reduced-motion: no-preference) and (max-width: 899px) and (min-height: 521px), (prefers-reduced-motion: no-preference) and (max-width: 1100px) and (max-aspect-ratio: 4/5) {
  @media (scripting: enabled) { nav { animation: dock-in .38s var(--motion); } }
  ul::before { transition: transform .38s cubic-bezier(.22,.82,.29,1.09); }
  .nav-item-link.current .glyph { animation: icon-land .42s ease-out; }
  .nav-item-link:active { transition:scale .12s ease; }
  @keyframes dock-in { from { opacity:.65; } }
  @keyframes icon-land {
    0% { translate:0 1px; scale:.9; }
    45% { translate:0 -3px; scale:1.09; }
    100% { translate:0 0; scale:1; }
  }
}
</style>
