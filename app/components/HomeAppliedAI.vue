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
      <p class="sample">Illustrative example</p>
      <div class="stack" aria-hidden="true">
        <div class="papers">
          <i v-for="i in 3" :key="i"><b /><b /><b /><b /></i>
        </div>
      </div>
      <div class="steps">
        <label v-for="(step, i) in steps" :key="step.title">
          <input type="radio" name="rag-step" :checked="i === 0" :aria-describedby="'step-' + i" />
          <span>{{ step.title }}</span>
        </label>
      </div>
      <p v-for="(step, i) in steps" :id="'step-' + i" :key="i" class="example">
        <strong>{{ step.title }}</strong> {{ step.description }}
      </p>
    </fieldset>
  </section>
</template>

<script setup lang="ts">
const steps = [
  { title: 'Ask', description: '“How do I undo a release?” The assistant converts the question into an embedding that represents its meaning.' },
  { title: 'Retrieve', description: 'Semantic search finds a guide called “Rollback”. The passage says to select the previous stable version and redeploy it.' },
  { title: 'Answer', description: 'Using that passage, the assistant replies, “Select the previous stable version and redeploy it.”' },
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
  background: #181818;
  padding: clamp(16px, 2vw, 32px);
  border: 1px solid #393939;
  border-radius: 18px;
}
legend { float: left; width: 100%; font-size: 1.22rem; font-weight: 600; margin: 0; }
.sample { clear: both; font-size: .92rem; }
.steps, .stack { display: none; }
.example { margin-top: 16px; }
strong { color: var(--brand); }
@supports selector(fieldset:has(input:checked)) {
  .steps { display: flex; gap: 6px; }
  label { flex: 1; margin: 0; position: relative; }
  input { position: absolute; inset: 0; opacity: 0; width: 100%; height: 100%; cursor: pointer; }
  label span { display: grid; place-items: center; min-height: 44px; border: 1px solid #666; border-radius: 8px; font-size: .9rem; }
  input:checked + span { background: var(--brand); border-color: var(--brand); color: #111; font-weight: 600; }
  input:focus-visible + span { outline: 3px solid white; outline-offset: 2px; }
  .example { min-height: 6.5em; }
  .example, strong { display: none; }
  fieldset:has(label:first-child input:checked) #step-0,
  fieldset:has(label:nth-child(2) input:checked) #step-1,
  fieldset:has(label:last-child input:checked) #step-2 { display: block; }
}
@supports (transform-style: preserve-3d) and selector(fieldset:has(input:checked)) {
  .stack {
    display: grid;
    place-items: center;
    height: 240px;
    perspective: 850px;
    background: radial-gradient(ellipse, #ff812d19, transparent 68%);
  }
  .papers {
    width: 132px;
    height: 154px;
    transform-style: preserve-3d;
    transform: rotateX(57deg) rotateZ(-34deg);
  }
  i {
    position: absolute;
    inset: 0;
    padding: 20px;
    border: 1px solid #999;
    border-radius: 12px;
    background: linear-gradient(120deg, #565656, #292929);
    box-shadow: 0 5px #151515, 0 15px 25px #0006;
    transform: translateZ(var(--z));
  }
  i:first-child { --z: -50px; }
  i:nth-child(2) { --z: 0px; }
  i:last-child { --z: 50px; }
  b { display: block; height: 5px; background: #fff6; margin-top: 10px; border-radius: 4px; }
  b:first-child { width: 32%; height: 12px; margin: 0 0 20px; }
  b:last-child { width: 64%; }
  fieldset:has(label:first-child input:checked) i:first-child,
  fieldset:has(label:nth-child(2) input:checked) i:nth-child(2),
  fieldset:has(label:last-child input:checked) i:last-child {
    border-color: #ffc297;
    background: linear-gradient(120deg, #ffaf71, #ff781d);
    transform: translate3d(-22px, -10px, calc(var(--z) + 10px));
    box-shadow: 0 5px #b34d0d, 0 10px 30px #ff812d44;
  }
  fieldset:has(label:nth-child(2) input:checked) .papers { transform: rotateX(57deg) rotateZ(-22deg); }
  fieldset:has(label:last-child input:checked) .papers { transform: rotateX(51deg) rotateZ(-12deg); }
  @media (prefers-reduced-motion: no-preference) {
    i, .papers { transition: transform .32s ease-out; }
  }
}
@media(max-width: 800px) { section { grid-template-columns: minmax(0, 1fr); } }
@media(max-width: 400px) {
  .papers { scale: .86; }
  label span { font-size: .8rem; }
  .example { min-height: 8em; }
}
</style>
