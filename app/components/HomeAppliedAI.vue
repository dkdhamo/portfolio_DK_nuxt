<template>
  <section id="applied-ai" aria-labelledby="ai-title">
    <div class="stories">
      <h2 id="ai-title">Applied AI</h2>
      <article>
        <small>Professional work</small>
        <h3>Azure DevOps assistant</h3>
        <p>I built a Model Context Protocol (MCP) server in TypeScript so developers can ask an assistant about a build without leaving their workflow.</p>
        <NuxtLink prefetch-on="interaction" to="/portfolio/azure-devops-mcp-server">Explore the Azure DevOps integration <span aria-hidden="true">→</span></NuxtLink>
      </article>
      <article>
        <small>Academic project</small>
        <h3>Document search with RAG</h3>
        <p>I used retrieval-augmented generation (RAG) to answer questions from technical documents. Pinecone finds relevant passages and a React interface streams the answer.</p>
        <NuxtLink prefetch-on="interaction" to="/portfolio/rag-knowledge-assistant">Explore the knowledge assistant <span aria-hidden="true">→</span></NuxtLink>
      </article>
    </div>
    <fieldset id="retrieval" tabindex="-1">
      <legend>How retrieval works</legend>
      <p class="sample">Local search · Three sample passages · No live AI</p>
      <form class="query" @submit.prevent="search(draft)">
        <input v-model="draft" aria-label="Search the sample guide" type="search" maxlength="120" autocomplete="off" required />
        <button type="submit">Search</button>
      </form>
      <div class="prompts" aria-label="Sample searches" role="group">
        <button v-for="item in guide" :key="item.title" type="button" @click="search(item.question)">{{ item.title }}</button>
      </div>
      <noscript>Sample question · How do I undo a release?</noscript>
      <RetrievalInstrument :stage="active" :slot-index="result.best?.index ?? -1" />
      <div class="steps">
        <label v-for="(step, i) in steps" :key="step.title">
          <input type="radio" name="rag-step" :checked="i === active" @change="active = i" :aria-describedby="'step-' + i" />
          <span><b aria-hidden="true">0{{ i + 1 }}</b>{{ step.title }}</span>
        </label>
      </div>
      <div role="status" class="sr-only">{{ query }} · {{ steps[active]?.description }}</div>
      <p v-for="(step, i) in steps" :id="'step-' + i" :key="i" class="example">
        <strong>{{ step.title }}</strong> {{ step.description }}
      </p>
      <details class="rank">
        <summary>How the matches rank</summary>
        <p>This demo compares shared words using cosine similarity. My academic project used embeddings. The scores measure word overlap.</p>
        <ol>
          <li v-for="hit in result.matches" :key="hit.title">
            <span>{{ hit.title }}</span>
            <meter :value="hit.score" min="0" max="1" :aria-label="hit.title" />
            {{ hit.score.toFixed(2) }}
          </li>
        </ol>
      </details>
    </fieldset>
  </section>
</template>

<script setup lang="ts">
import { guide, retrieve } from '#shared/retrieval'

const active = ref(0)
const query = ref<string>(guide[0].question)
const draft = ref(query.value)
const result = computed(() => retrieve(query.value))

function search(text: string) {
  draft.value = query.value = text.trim()
  active.value = 1
}

const steps = computed(() => {
  const { words, best } = result.value
  return [
    { title: 'Ask', description: words.length ? `The question becomes a word vector. Search terms include “${words.slice(0, 4).join('”, “')}”.` : 'Try a question about builds, tests or releases.' },
    { title: 'Retrieve', description: best ? `“${best.title}” ranks first. Matching words include “${best.overlap.join('”, “')}”.` : 'No matching passage. Try “build status” or “test log”.' },
    { title: 'Answer', description: best ? `“${best.text}” — Sample guide, ${best.title}` : 'There is no passage to quote for this question.' },
  ]
})
</script>

<style scoped>
section {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: clamp(30px, 6vw, 90px);
  padding-block: clamp(28px, 4vw, 48px);
  border-bottom: 1px solid var(--rule);
  scroll-margin-top: 20px;
}
h2 { font: 600 clamp(1.55rem, 3vw, 2.125rem)/1.22 Poppins, sans-serif; letter-spacing: -.045em; margin: 0 0 24px; }
article { margin-top: 24px; }
small, a { color: var(--brand); font-weight: 600; font-size: .94rem; }
h3 { font-size: 1.2rem; font-weight: 600; margin: 6px 0; }
p { font: 1.04rem/1.6 'Open Sans', sans-serif; color: #d4d3d0; margin: 0; }
a { display: inline-block; padding-block: 10px; min-height: 44px; }
a:hover { color: var(--paper); }
fieldset {
  overflow-wrap: anywhere;
  scroll-margin-top: 24px;
  min-width: 0;
  align-self: center;
  background: #171f1e;
  padding: clamp(16px, 2vw, 32px);
  border: 1px solid #393939;
  border-radius: 6px;
}
legend { float: left; width: 100%; font-size: 1.22rem; font-weight: 600; margin: 0; }
.sample { clear: both; font-size: .85rem; }
#retrieval { scroll-margin-block: 16px; }
#retrieval:focus-visible { outline: 2px solid var(--brand); outline-offset: 3px; }
.query { display: flex; gap: 6px; margin-top: 12px; }
.query input, button { background: #101515; color: var(--paper); border: 1px solid #637471; border-radius: 4px; min-height: 44px; padding: 6px 10px; }
.query input { min-width: 0; flex: 1; font: 1rem 'Open Sans', sans-serif; }
.query input:focus { outline: 2px solid var(--brand); }
.query button { color: #151918; background: var(--brand); border-color: var(--brand); font-size: .88rem; font-weight: 600; }
.prompts { display: flex; flex-wrap: wrap; gap: 0 14px; }
.prompts button { color: #ffd2b6; background: transparent; font-size: .81rem; padding: 0; border: none; }
.prompts button:hover { text-decoration: underline; text-underline-offset: 4px; }
.rank { border-top: 1px solid var(--rule); margin-top: 12px; }
.rank summary { cursor: pointer; font-size: .9rem; padding-block: 12px; color: var(--brand); }
.rank p { font-size: .9rem; }
.rank ol { margin: 12px 0 0; padding: 0; }
.rank li { display: grid; align-items: center; gap: 8px; grid-template-columns: 1fr 35% auto; font: 13px/2 monospace; }
.rank meter { width: 100%; }
@media (scripting: none) { .query, .prompts { display: none; } }
.steps { display: none; }
.example { margin-top: 16px; }
strong { color: var(--brand); }
@supports selector(fieldset:has(input:checked)) {
  .steps { display: flex; gap: 6px; }
  label { flex: 1; margin: 0; position: relative; }
  .steps input { position: absolute; inset: 0; opacity: 0; width: 100%; height: 100%; cursor: pointer; }
  label b { font: 12px/1 monospace; }
  input:checked + span b::after { content: ' ✓'; }
  label span { display: grid; padding: 6px 0; gap: 3px; place-items: center; min-height: 44px; border: 1px solid #666; border-radius: 3px; font-size: .9rem; }
  input:checked + span { background: var(--brand); border-color: var(--brand); color: #111; font-weight: 600; }
  input:focus-visible + span { outline: 3px solid white; outline-offset: 2px; }
  .example { min-height: 4.8em; overflow-wrap: anywhere; }
  .example, strong { display: none; }
  fieldset:has(.steps label:first-child input:checked) #step-0,
  fieldset:has(.steps label:nth-child(2) input:checked) #step-1,
  fieldset:has(.steps label:last-child input:checked) #step-2 { display: block; }
}
@media(max-width: 800px) { section { grid-template-columns: minmax(0, 1fr); } }
@media(max-width: 400px) {
  label span { font-size: .875rem; }
  .example { min-height: 6.4em; }
}
</style>
