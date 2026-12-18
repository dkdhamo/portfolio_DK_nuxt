<template>
  <section id="applied-ai" aria-labelledby="ai-title">
    <div class="stories">
      <h2 id="ai-title">Applied AI</h2>
      <article>
        <small>Professional work</small>
        <h3>Developer tools</h3>
        <p>I built a Model Context Protocol (MCP) server in TypeScript so developers can ask an assistant about a build without leaving their workflow.</p>
        <NuxtLink prefetch-on="interaction" to="/portfolio/azure-devops-mcp-server">Explore the Azure DevOps integration <span aria-hidden="true">→</span></NuxtLink>
      </article>
      <article>
        <small>Academic project</small>
        <h3>Document search</h3>
        <p>I used retrieval-augmented generation (RAG) to answer questions from technical documents. Pinecone finds relevant passages and a React interface streams the answer.</p>
        <NuxtLink prefetch-on="interaction" to="/portfolio/rag-knowledge-assistant">Explore the knowledge assistant <span aria-hidden="true">→</span></NuxtLink>
      </article>
    </div>
    <fieldset>
      <legend>How retrieval works</legend>
      <p class="sample">Sample question · “How do I undo a release?”</p>
      <RetrievalInstrument :stage="active" />
      <div class="steps">
        <label v-for="(step, i) in steps" :key="step.title">
          <input type="radio" name="rag-step" :checked="i === active" @change="active = i" :aria-describedby="'step-' + i" />
          <span><b aria-hidden="true">0{{ i + 1 }}</b>{{ step.title }}</span>
        </label>
      </div>
      <p v-for="(step, i) in steps" :id="'step-' + i" :key="i" class="example">
        <strong>{{ step.title }}</strong> {{ step.description }}
      </p>
    </fieldset>
  </section>
</template>

<script setup lang="ts">
const active = ref(0)

const steps = [
  { title: 'Ask', description: 'The encoder turns the question into a vector. The index holds vectors for passages from the release guide.' },
  { title: 'Retrieve', description: 'The closest matching passage comes from “Rollback”. It says “Redeploy the last stable version.”' },
  { title: 'Answer', description: 'The model receives the question and the passage together. Its answer is “Select the previous stable version and redeploy it.”' },
]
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
  min-width: 0;
  align-self: center;
  background: #171f1e;
  padding: clamp(16px, 2vw, 32px);
  border: 1px solid #393939;
  border-radius: 6px;
}
legend { float: left; width: 100%; font-size: 1.22rem; font-weight: 600; margin: 0; }
.sample { clear: both; font-size: .92rem; }
.steps { display: none; }
.example { margin-top: 16px; }
strong { color: var(--brand); }
@supports selector(fieldset:has(input:checked)) {
  .steps { display: flex; gap: 6px; }
  label { flex: 1; margin: 0; position: relative; }
  input { position: absolute; inset: 0; opacity: 0; width: 100%; height: 100%; cursor: pointer; }
  label b { font: 12px/1 monospace; }
  input:checked + span b::after { content: ' ✓'; }
  label span { display: grid; padding: 6px 0; gap: 3px; place-items: center; min-height: 44px; border: 1px solid #666; border-radius: 3px; font-size: .9rem; }
  input:checked + span { background: var(--brand); border-color: var(--brand); color: #111; font-weight: 600; }
  input:focus-visible + span { outline: 3px solid white; outline-offset: 2px; }
  .example { min-height: 6.5em; }
  .example, strong { display: none; }
  fieldset:has(label:first-child input:checked) #step-0,
  fieldset:has(label:nth-child(2) input:checked) #step-1,
  fieldset:has(label:last-child input:checked) #step-2 { display: block; }
}
@media(max-width: 800px) { section { grid-template-columns: minmax(0, 1fr); } }
@media(max-width: 400px) {
  label span { font-size: .875rem; }
  .example { min-height: 8em; }
}
</style>
