<template>
  <section id="applied-ai" :aria-label="copy.ai">
    <SiteBlocks group="ai">
      <template #stories>
        <div class="stories">
          <h2 id="ai-title">{{ copy.ai }}</h2>
          <p class="ai-intro">{{ copy.aiIntro }}</p>
          <article v-for="(story, i) in home.stories" :key="i">
            <small>{{ story.context }}</small>
            <h3>{{ story.title }}</h3>
            <p>{{ story.description }}</p>
            <NuxtLink prefetch-on="interaction" :to="story.to">{{ story.link }} <span aria-hidden="true">→</span></NuxtLink>
          </article>
          <div class="build-demo" v-if="home.stories.some(story => story.to === '/portfolio/azure-devops-mcp-server')">
            <small>MCP example · Simulated data</small>
            <h3>Did build 42 pass?</h3>
            <label class="record">Build record
              <select v-model="record">
                <option v-for="(build, i) in home.builds" :key="i" :value="i">{{ build.state }}</option>
              </select>
            </label>
            <div class="route" aria-hidden="true" :key="record"><span>Assistant</span><i /><span>MCP</span><i /><span>DevOps</span></div>
            <p role="status"><span class="answer-change" :key="record">{{ home.builds[record]?.answer }}</span></p>
            <details class="exchange">
              <summary>Inspect the tool call</summary>
              <p>Illustrative MCP exchange · No external request</p>
              <code>get_build({ "id": 42 })</code>
              <code>{{ JSON.stringify({ id: 42, state: home.builds[record]?.state }, null, 2) }}</code>
              <p>The API supplies the build record. The assistant explains it in plain language. A failure reason would require more evidence.</p>
            </details>
          </div>
        </div>
      </template>
      <template #retrieval>
        <fieldset id="retrieval" tabindex="-1">
          <legend>{{ copy.retrieval }}</legend>
          <p class="sample">Local search · Three sample passages · No live AI</p>
          <form class="query" @submit.prevent="search(draft)">
            <input v-model="draft" aria-label="Search the sample guide" type="search" maxlength="120" autocomplete="off" required />
            <button type="submit">Search</button>
          </form>
          <div class="prompts" aria-label="Sample searches" role="group">
            <button v-for="(item, i) in guide" :key="i" type="button" @click="search(item.question)">{{ item.title }}</button>
          </div>
          <noscript>Sample question · {{ query }}</noscript>
          <!-- The form remains interactive while the 3D controls hydrate near the viewport. -->
          <LazyRetrievalInstrument :hydrate-on-visible="{ rootMargin: '180px' }"
            :stage="active" :slot-index="result.best?.index ?? -1" />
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
          <div class="evidence" v-if="active !== 0" :key="query">
            <template v-if="result.best">
              <small>Source {{ result.best.index + 1 }} of {{ guide.length }} · {{ result.best.title }}</small>
              <p v-if="active === 1">{{ result.best.text }}</p>
              <p v-else>The answer quotes the selected passage directly. Change the question to check which source supports it.</p>
            </template>
            <template v-else>
              <small>No supporting source</small>
              <p>Without a matching passage, this demo leaves the question unanswered.</p>
            </template>
          </div>
          <details class="rank">
            <summary>How the matches rank</summary>
            <p>This demo compares shared words using cosine similarity. My academic project used embeddings. The scores measure word overlap.</p>
            <ol>
              <li v-for="hit in result.matches" :key="hit.index">
                <span>{{ hit.title }}</span>
                <meter :value="hit.score" min="0" max="1" :aria-label="hit.title" />
                {{ hit.score.toFixed(2) }}
                <span class="matched">Shared terms · {{ hit.overlap.join(', ') || 'none' }}</span>
              </li>
            </ol>
          </details>
        </fieldset>
      </template>
    </SiteBlocks>

  </section>
</template>

<script setup lang="ts">
const { copy } = useSiteLayout()
import type { Homepage } from '#shared/home'
const props = defineProps<{ home: Homepage }>()
const guide = computed(() => props.home.passages)
import { retrieve } from '#shared/retrieval'

const record = ref(0)
const active = ref(0)
const query = ref<string>(guide.value[0]!.question)
const draft = ref(query.value)
const result = computed(() => retrieve(query.value, guide.value))

function search(text: string) {
  draft.value = query.value = text.trim()
  active.value = 1
}

const steps = computed(() => {
  const { words, best } = result.value
  return [
    { title: 'Ask', description: words.length ? `The question becomes a word vector. Search terms include “${words.slice(0, 4).join('”, “')}”.` : 'Try one of the sample questions.' },
    { title: 'Retrieve', description: best ? `“${best.title}” ranks first. Matching words include “${best.overlap.join('”, “')}”.` : 'No matching passage. Try a sample search.' },
    { title: 'Answer', description: best ? `“${best.text}” — Sample guide, ${best.title}` : 'There is no passage to quote for this question.' },
  ]
})
</script>

<style scoped>
.answer-change { display:block; }
.ai-intro { color:#d0ddda; max-width:50ch; line-height:1.65; margin-block:0 20px; }
.evidence { border-left:3px solid #8edfcc; padding:12px 15px; background:#192b29; margin-block:14px; overflow-wrap:anywhere; }
.evidence small { color:#a3e6d5; font: .82rem/1.5 monospace; }
.evidence p { margin:6px 0 0; font-size:.95rem; }
@media(prefers-reduced-motion:no-preference) {
  .steps label span { transition: color .18s, background-color .18s, border-color .18s; }
  .steps input:checked + span b { animation: step-in .26s var(--motion); }
  @keyframes step-in { from { scale:.75; translate:0 3px; } }
}
.exchange { margin-top:10px; }
.exchange summary { padding:11px 0; min-height:44px; color:var(--brand); font-weight:600; }
.exchange code { display:block; color:#b6eadb; padding:10px 14px; margin-block:8px; background:#0a1112; white-space:pre-wrap; overflow-wrap:anywhere; border-left:2px solid #507e72; }
.exchange p { font-size:.93rem; }
.build-demo { margin-top:24px; padding-top:22px; border-top:1px solid var(--rule); }
.build-demo .record { font-size:.9rem; margin:8px 0; color:#cfddda; width:100%; text-align:left; }
.record select { background:#1a2927; color:var(--paper); font:inherit; border:1px solid #74918b; border-radius:7px; padding:8px; min-height:44px; max-width:100%; margin-left:6px; }
.record select:focus-visible { outline:2px solid var(--brand); outline-offset:2px; }
.route { display:flex; gap:10px; align-items:center; color:#b9dcd4; font: .85rem/2 monospace; margin:6px 0 12px; }
.route i { flex:1; height:2px; background:#395b57; position:relative; }
.route i::after { content:''; position:absolute; width:8px; height:8px; border-radius:50%; background:var(--brand); right:0; top:-3px; }
@media(prefers-reduced-motion:no-preference) {
  .route i::after { animation:travel .42s ease-out both; }
  .route i:last-of-type::after { animation-delay:.32s; }
  @keyframes travel { from { right:100%; opacity:.35; } }
}
@media(max-width:460px) { .record select { display:block; width:100%; margin:6px 0; } }
@media(scripting:none) { .build-demo { display:none; } }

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
.rank .matched { grid-column:1/-1; color:#a8d4c8; margin:-8px 0 7px; }
.rank meter { width: 100%; }
@media (scripting: none) { .query, .prompts { display: none; } }
.steps { display: none; }
.example { margin-top: 16px; }
strong { color: var(--brand); }
@supports selector(fieldset:has(input:checked)) {
  .steps { display: flex; gap: 6px; }
  .steps label { flex: 1; margin: 0; position: relative; }
  .steps input { position: absolute; inset: 0; opacity: 0; width: 100%; height: 100%; cursor: pointer; }
  label b { font: 12px/1 monospace; }
  input:checked + span b::after { content: ' ✓'; }
  .steps label span { display: grid; padding: 6px 0; gap: 3px; place-items: center; min-height: 44px; border: 1px solid #666; border-radius: 3px; font-size: .9rem; }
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
.stories:only-child, #retrieval:only-child { grid-column:1/-1; }
</style>
