<template>
  <JourneyStop name="ai" hint="Click a tool to send it a question.">
    <h2 id="ai-title">{{ stop.title }}</h2>
    <p>{{ stop.detail }}</p>
    <div class="questions" role="group" aria-label="Questions to ask">
      <button v-for="item in questions" :key="item" type="button" :aria-pressed="item === question" @click="send(item)">{{ item }}</button>
    </div>
    <div ref="box" class="answer">
      <ol aria-hidden="true"><li v-for="(name, i) in route" :key="i" :class="{ lit: lookup.asked && lookup.step >= i }">{{ name }}</li></ol>
      <p role="status"><template v-if="lookup.done && lookup.tool === 'signals'"><span v-for="(item, i) in home.findings" :key="i" class="finding" :class="{ last: i === home.findings.length - 1 }"><b>{{ item.source }}</b> {{ item.text }}</span></template>
        <template v-else-if="lookup.done"><strong>{{ reply.text }}</strong><small>{{ reply.source }}</small></template>
        <template v-else-if="lookup.running">Looking it up…</template><template v-else>Pick a question or ask your own. The assistant chooses the tool.</template></p>
      <div v-if="lookup.done && question && (fact || !reply.known)" class="onward">
        <NuxtLink v-if="fact" class="handoff" prefetch-on="interaction" :to="fact.to" :external="outside" :target="outside ? '_blank' : undefined" :data-track="fact.track">{{ fact.link }} <span aria-hidden="true">{{ outside ? '↗' : '→' }}</span></NuxtLink>
        <button type="button" class="handoff" @click="handOver(question)">{{ fact ? 'Ask me yourself' : 'Send this question to me instead' }} <span aria-hidden="true">→</span></button>
      </div>
      <label v-if="lookup.asked && lookup.tool === 'builds'">Sample build record
        <select v-model="build"><option v-for="(item, i) in home.builds" :key="i" :value="i">{{ item.state }}</option></select>
      </label>
    </div>
    <form class="request" method="dialog" @submit.prevent="askOwn">
      <label for="ask">Ask your own question</label>
      <div><input id="ask" ref="field" v-model="own" type="text" maxlength="120" autocomplete="off" enterkeyhint="send" :placeholder="example" />
        <button type="submit">Ask</button></div>
    </form>
    <p class="more"><JourneyStudy :slug="stop.project" /><NuxtLink v-for="story in stories" :key="story.to + story.link" prefetch-on="interaction" :to="story.to">{{ story.link }} <span aria-hidden="true">→</span></NuxtLink></p>
    <p v-if="stop.note" class="note">{{ stop.note }}</p>
  </JourneyStop>
</template>

<script setup lang="ts">
import type { StopText } from '#shared/journey'
import type { Homepage } from '#shared/home'
import { chooseTool } from '#shared/sims'
import { retrieve } from '#shared/retrieval'
import { answerAbout, type Facts } from '#shared/answers'
import { companyOf, currentJob } from '#shared/career'
import { publishedKey } from '~/composables/useJourney'

const props = defineProps<{ stop: StopText; home: Homepage; sent: string; facts: Facts }>()
const journey = useJourney()
const lookup = journey.lookup
const testQuestion = 'Why did the load test fail?'
const buildQuestion = 'Did build 42 pass?'
const published = inject(publishedKey)
const stories = computed(() => props.home.stories.filter(story => !story.to.startsWith('/portfolio/') || published?.value.has(story.to.slice(11))))
const question = ref('')
/** The field below the answer. An empty field asks its example, which the main technologies always answer. */
const own = ref(''), typed = ref(''), field = ref<HTMLInputElement>(), example = 'What are your skills?'
const early = useEarlyText({ ask: '#ask' })
onMounted(() => { if (early.ask) own.value = early.ask })
const build = ref(0)
const box = ref<HTMLElement>()
/** Whether the visitor waits for this answer. Someone who only scrolls past keeps their place. */
let waits = false
/** Shows that the assistant also knows the person behind this site. */
const ownQuestion = computed(() => { const job = currentJob(props.facts.jobs); return job ? [`What did you build at ${companyOf(job.company)}?`] : [] })
const questions = computed(() => [...new Set([typed.value || props.sent, testQuestion, buildQuestion, props.home.passages[0]!.question, ...ownQuestion.value].filter(Boolean))].slice(0, 4))
const fact = computed(() => question.value ? answerAbout(question.value, props.facts) : undefined)
/** The resume, LinkedIn and GitHub open beside this page. */
const outside = computed(() => !!fact.value && /^\/resume$|^https?:/.test(fact.value.to))
const route = computed(() => ['Assistant', 'MCP server', { builds: 'Azure DevOps', documents: 'Documents', signals: 'Test data' }[lookup.tool], 'MCP server', 'Assistant'])
const reply = computed(() => {
  if (fact.value) return { text: fact.value.text, source: `Source: ${fact.value.source}`, known: true }
  if (lookup.tool === 'builds') return { text: props.home.builds[build.value]?.answer ?? '', source: 'Source: sample build record', known: true }
  if (lookup.tool === 'signals') return { text: '', source: '', known: true }
  const { best } = retrieve(question.value, props.home.passages)
  return best ? { text: best.text, source: `Source: “${best.title}” in the sample guide`, known: true }
    : { text: 'No document matches, so the assistant does not guess.', source: 'Ask about my work, a skill, or how to undo a release.', known: false }
})
function send(text: string, pressed = true) {
  question.value = text
  waits = pressed
  const tool = fact.value ? 'documents' : chooseTool(text)
  journey.ask(tool)
  const found = tool !== 'documents' || !!retrieve(text, props.home.passages).best
  Object.assign(journey.deeds, { question: text, answeredBy: fact.value ? 'Answered from this site' : found ? 'Answered from ' + { builds: 'a build record', documents: 'a document', signals: 'test data' }[tool] : 'No document matched' })
  if (pressed) journey.show(box.value)
}
function askOwn() {
  typed.value = own.value.trim() || example
  own.value = ''
  // A phone's keyboard would cover the answer. With a real keyboard the next question can follow at once.
  if (matchMedia('(pointer: coarse)').matches) field.value?.blur()
  send(typed.value)
}
// The answer is longer than the line it replaces.
watch(() => lookup.done, done => { if (done && waits) journey.show(box.value) })
/** The 3D tools use the same questions as the buttons. */
function useTool(index: number) { send([buildQuestion, props.home.passages[0]!.question, testQuestion][index]!) }
defineExpose({ useTool })
// The question typed at the start is answered when the visitor arrives here. This looks in the same moment, because an arrival also ends the way here.
watch(journey.current, name => {
  if (name !== 'ai' || !props.sent || question.value === props.sent || lookup.asked) return
  // "Send it" brings the visitor straight here when this is the first stop.
  const brought = journey.heading === 'ai'
  send(props.sent, false)
  waits = brought
}, { flush: 'sync' })
watch(() => props.sent, () => { lookup.asked = 0; lookup.position = 0; question.value = typed.value = '' })
</script>
