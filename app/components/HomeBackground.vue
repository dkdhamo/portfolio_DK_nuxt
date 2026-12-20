<template>
  <section class="background" aria-label="Engineering background">
    <SiteBlocks group="background">
      <template #expertise>
        <section aria-labelledby="expertise">
          <h2 id="expertise">{{ copy.expertise }}</h2>
          <ul>
            <li v-for="(area, i) in areas" :key="i">
              <h3>{{ area.name }}</h3>
              <p>{{ area.stack }}</p>
              <NuxtLink prefetch-on="interaction" :to="area.to" :external="area.to.startsWith('#')">{{ area.link }} <span aria-hidden="true">→</span></NuxtLink>
            </li>
          </ul>
        </section>
      </template>
      <template #experience>
        <section v-if="entries.length" aria-labelledby="experience">
          <h2 id="experience">{{ copy.experience }}</h2>
          <ol>
            <li v-for="entry in entries" :id="'experience-' + entry.id" :key="entry.id" tabindex="-1">
              <small>{{ entry.type === 'certification' ? 'Certification · ' : '' }}{{ entry.year }}</small>
              <h3>{{ entry.title }}</h3>
              <p v-if="entry.type === 'education' || entry.type === 'certification'">{{ entry.company }}</p>
              <p v-if="entry.description">{{ entry.description }}</p>
            </li>
          </ol>
        </section>
      </template>
    </SiteBlocks>

  </section>
</template>

<script setup lang="ts">
const { copy, blocks } = useSiteLayout()
import type { Homepage } from '#shared/home'
type Entry = {
  id: number
  year: string
  title: string
  description: string | null
  company: string
  type: string
}
const props = defineProps<{ entries: Entry[]; expertise: Homepage['expertise'] }>()
const roleLink = (title: string) => {
  const entry = props.entries.find(e => e.type === 'work' && e.title === title)
  return entry && blocks('background').includes('experience') ? '#experience-' + entry.id : '/about'
}
const areas = computed(() => props.expertise.map(item => ({
  ...item, to: item.to.startsWith('role:') ? roleLink(item.to.slice(5)) : item.to,
})))
</script>

<style scoped>
.background {
  display: grid;
  grid-template-columns: 42% 1fr;
  gap: clamp(42px, 5vw, 68px);
  padding-block: clamp(28px, 4vw, 48px);
  border-bottom: 1px solid var(--rule);
  overflow-wrap: anywhere;
}
h2 { font: 600 clamp(1.55rem, 3vw, 2.125rem)/1.22 Poppins, sans-serif; letter-spacing: -.045em; margin: 0 0 24px; }
ul, ol { list-style: none; padding: 0; margin: 0; }
h3 { font-size: 1.2rem; letter-spacing: -.025em; font-weight: 600; margin: 0; }
p { margin: 6px 0 0; font: 400 1.04rem/1.6 'Open Sans', sans-serif; color: #d4d3d0; }
ul li + li { border-top: 1px solid var(--rule); padding-top: 20px; margin-top: 12px; }
a, small { color: var(--brand); font-size: .94rem; font-weight: 600; }
a { display: inline-flex; align-items: center; min-height: 44px; gap: .6em; }
a:hover { text-decoration: underline; text-underline-offset: 4px; }
small { display: block; margin-bottom: 8px; }
ol li { position: relative; padding-left: 30px; scroll-margin-top: 112px; }
ol li:not(:last-child) { padding-bottom: 36px; }
ol li:not(:last-child)::before { content: ''; position: absolute; left: 5px; top: 12px; height: 100%; border-left: 1px solid var(--rule); }
ol li::after { content: ''; position: absolute; left: 0; top: 6px; width: 11px; height: 11px; border-radius: 50%; background: var(--brand); }
li:target h3 { color: var(--brand); }
@media (max-width: 900px) {
  .background { grid-template-columns: 1fr; }
  h2 { margin-bottom: 24px; }
}
.background section:only-child { grid-column:1/-1; }
</style>
