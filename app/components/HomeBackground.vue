<template>
  <section class="background" aria-label="Engineering background">
    <section aria-labelledby="expertise">
      <h2 id="expertise">Technical Expertise</h2>
      <ul>
        <li v-for="area in areas" :key="area.name">
          <h3>{{ area.name }}</h3>
          <p>{{ area.stack }}</p>
          <NuxtLink prefetch-on="interaction" :to="area.to" :external="area.to.startsWith('#')">{{ area.link }} <span aria-hidden="true">→</span></NuxtLink>
        </li>
      </ul>
    </section>
    <section v-if="entries.length" aria-labelledby="experience">
      <h2 id="experience">Experience &amp; Education</h2>
      <ol>
        <li v-for="entry in entries" :id="'experience-' + entry.id" :key="entry.id" tabindex="-1">
          <small>{{ entry.year }}</small>
          <h3>{{ entry.title }}</h3>
          <p v-if="entry.type === 'education'">{{ entry.company }}</p>
          <p v-if="entry.description">{{ entry.description }}</p>
        </li>
      </ol>
    </section>
  </section>
</template>

<script setup lang="ts">
type Entry = {
  id: number
  year: string
  title: string
  description: string | null
  company: string
  type: string
}
const props = defineProps<{ entries: Entry[] }>()
const roleLink = (title: string) => {
  const entry = props.entries.find(e => e.type === 'work' && e.title === title)
  return entry ? '#experience-' + entry.id : '/about'
}
const areas = computed(() => [
  { name: 'Backend & search', stack: 'C#, ASP.NET Core, Elasticsearch, Redis', link: 'Search in production', to: roleLink('Software Engineer') },
  { name: 'Applied AI', stack: 'Node.js, TypeScript, Model Context Protocol', link: 'Azure DevOps MCP server', to: '/portfolio/azure-devops-mcp-server' },
  { name: 'Full-stack development', stack: 'React, Material UI, .NET, SQL Server', link: 'Shared UI components', to: roleLink('Full Stack Engineer') },
  { name: 'Retrieval & semantic search', stack: 'Embeddings, Pinecone, React, TypeScript', link: 'Academic RAG assistant', to: '/portfolio/rag-knowledge-assistant' },
])
</script>

<style scoped>
.background {
  display: grid;
  grid-template-columns: 42% 1fr;
  gap: clamp(42px, 6vw, 92px);
  padding-block: clamp(40px, 5vw, 76px);
  border-bottom: 1px solid var(--rule);
  overflow-wrap: anywhere;
}
h2 { font-size: clamp(1.65rem, 3vw, 2.7rem); letter-spacing: -.045em; font-weight: 800; margin: 0 0 32px; }
ul, ol { list-style: none; padding: 0; margin: 0; }
h3 { font-size: clamp(1.14rem, 1.55vw, 1.42rem); letter-spacing: -.025em; font-weight: 600; margin: 0; }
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
</style>
