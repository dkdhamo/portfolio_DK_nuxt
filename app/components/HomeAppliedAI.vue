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
      <div class="stack" aria-hidden="true" @pointermove="tilt" @pointerleave="reset" @pointercancel="reset" @pointerup="reset">
        <div class="assembly">
          <div v-for="(step, i) in steps" :key="step.title" class="plate">
            <svg viewBox="0 0 176 124" fill="none" stroke="currentColor" stroke-width="1.4">
              <g opacity=".6">
                <path d="M0 30H25L42 47H62M0 48H22L32 58H62M0 90H36L54 72H62M176 78H149L135 64H114M176 34H153L136 51H114M176 96H145L124 75H114"/>
                <path d="M45 0V16L70 41M133 0V16L108 41M54 124V103L72 85M123 124V99L107 83"/>
                <circle v-for="x in [11,165]" :key="x" :cx="x" cy="11" r="3"/>
              </g>
              <rect x="61" y="36" width="54" height="51" rx="7" stroke-width="2"/>
              <g stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
                <path v-if="i === 0" d="M74 49H102V68H86L78 75V68H74ZM83 58H93"/>
                <g v-else-if="i === 1"><circle cx="85" cy="58" r="10"/><path d="M93 66L102 75"/></g>
                <path v-else d="M77 61L85 69L100 53"/>
              </g>
              <path class="signal" d="M0 48H22L32 58H60M116 64H135L149 78H176" stroke-width="3"/>
            </svg>
          </div>
        </div>
      </div>
      <div class="steps">
        <label v-for="(step, i) in steps" :key="step.title">
          <input type="radio" name="rag-step" :checked="i === 0" :aria-describedby="'step-' + i" />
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
function tilt(event: PointerEvent) {
  if (event.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const surface = event.currentTarget as HTMLElement
  const rect = surface.getBoundingClientRect()
  surface.style.setProperty('--yaw', ((event.clientX - rect.left) / rect.width - .5) * 18 + 'deg')
  surface.style.setProperty('--pitch', (.5 - (event.clientY - rect.top) / rect.height) * 10 + 'deg')
}

function reset(event: PointerEvent) {
  const surface = event.currentTarget as HTMLElement
  surface.style.removeProperty('--yaw')
  surface.style.removeProperty('--pitch')
}

const steps = [
  { title: 'Ask', description: 'The assistant converts the question into an embedding that represents its meaning.' },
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
  background: #171f1e;
  padding: clamp(16px, 2vw, 32px);
  border: 1px solid #393939;
  border-radius: 6px;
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
@supports (transform-style: preserve-3d) and selector(fieldset:has(input:checked)) {
  .stack {
    display: grid;
    place-items: center;
    height: 276px;
    perspective: 820px;
    overflow: hidden;
    background: radial-gradient(#41514d .8px, transparent 1px) center / 16px 16px;
  }
  .assembly {
    width: 162px;
    height: 114px;
    transform-style: preserve-3d;
    transform: rotateX(calc(57deg + var(--pitch, 0deg))) rotateZ(calc(var(--bearing, -32deg) + var(--yaw, 0deg)));
  }
  .plate {
    position: absolute;
    inset: 0;
    border: 1px solid #8da39c;
    border-radius: 10px;
    background: linear-gradient(135deg, #415551, #1e302f 60%, #30413c);
    color: #c5ddd4;
    box-shadow: 0 2px #526d68, 0 5px #243530, 0 7px #0c1211, 0 21px 22px #03070680;
    transform: translateZ(var(--depth));
  }
  .plate svg { display: block; width: 100%; height: 100%; }
  .plate:first-child { --depth: 72px; }
  .plate:nth-child(2) { --depth: 0px; }
  .plate:last-child { --depth: -72px; }
  .signal { opacity: 0; }
  fieldset:has(label:nth-child(2) input:checked) .assembly { --bearing: -19deg; }
  fieldset:has(label:last-child input:checked) .assembly { --bearing: -9deg; }
  fieldset:has(label:first-child input:checked) .plate:first-child,
  fieldset:has(label:nth-child(2) input:checked) .plate:nth-child(2),
  fieldset:has(label:last-child input:checked) .plate:last-child {
    background: linear-gradient(120deg, #ffd4a8, #ff914e 60%, #ffb467);
    color: #4b240d;
    border-color: #ffe2af;
    box-shadow: 0 2px #fa8741, 0 6px #a44a20, 0 7px #612709, 0 18px 28px #0007;
    transform: translate3d(-28px, 12px, var(--depth));
    --pulse: trace;
  }
  @media (prefers-reduced-motion: no-preference) {
    .plate, .assembly { transition: transform .45s cubic-bezier(.18,.78,.26,1); }
    .signal { animation: var(--pulse, none) .74s ease-out; stroke-dasharray: 24 140; }
    @keyframes trace {
      0% { stroke-dashoffset: 24; opacity: 1; }
      80% { opacity: 1; }
      100% { stroke-dashoffset: -140; opacity: 0; }
    }
  }
}
@media(max-width: 800px) { section { grid-template-columns: minmax(0, 1fr); } }
@media(max-width: 400px) {
  .assembly { scale: .8; }
  .stack { height: 234px; }
  label span { font-size: .875rem; }
  .example { min-height: 8em; }
}
@media (prefers-reduced-motion: reduce) {
  fieldset .stack .assembly { transform: rotateX(57deg) rotateZ(-24deg); }
  fieldset .stack .assembly .plate { transform: translateZ(var(--depth)) !important; }
}
</style>
