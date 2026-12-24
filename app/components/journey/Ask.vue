<template>
  <JourneyStop name="ai" hint="Click a tool to send it a question.">
    <h2 id="ai-title">{{ stop.title }}</h2>
    <p>{{ stop.detail }}</p>
    <div class="questions" role="group" aria-label="Questions to ask">
      <button v-for="item in questions" :key="item" type="button" :aria-pressed="item === question" @click="send(item)">{{ item }}</button>
    </div>
    <div class="answer">
      <ol aria-hidden="true"><li v-for="(name, i) in route" :key="i" :class="{ lit: lookup.asked && lookup.step >= i }">{{ name }}</li></ol>
      <p role="status"><template v-if="lookup.done && lookup.tool === 'signals'"><span v-for="(item, i) in home.findings" :key="i" class="finding" :class="{ last: i === home.findings.length - 1 }"><b>{{ item.source }}</b> {{ item.text }}</span></template>
        <template v-else-if="lookup.done"><strong>{{ reply.text }}</strong><small>{{ reply.source }}</small></template>
        <template v-else-if="lookup.running">Looking it up…</template><template v-else>Pick a question. The assistant chooses the tool.</template></p>
      <button v-if="lookup.done && question && !reply.known" type="button" class="handoff" @click="handOver(question)">Send this question to me instead <span aria-hidden="true">→</span></button>
      <label v-if="lookup.asked && lookup.tool === 'builds'">Sample build record
        <select v-model="build"><option v-for="(item, i) in home.builds" :key="i" :value="i">{{ item.state }}</option></select>
      </label>
    </div>
    <p class="more"><JourneyStudy :slug="stop.project" /><NuxtLink v-for="story in stories" :key="story.to + story.link" prefetch-on="interaction" :to="story.to">{{ story.link }} <span aria-hidden="true">→</span></NuxtLink></p>
    <p v-if="stop.note" class="note">{{ stop.note }}</p>
  </JourneyStop>
</template>

<script setup lang="ts">
import type { StopText } from '#shared/journey'
import type { Homepage } from '#shared/home'
import { chooseTool } from '#shared/sims'
import { retrieve } from '#shared/retrieval'
import { publishedKey } from '~/composables/useJourney'

const props = defineProps<{ stop: StopText; home: Homepage; sent: string }>()
const journey = useJourney()
const lookup = journey.lookup
const testQuestion = 'Why did the load test fail?'
const buildQuestion = 'Did build 42 pass?'
const published = inject(publishedKey)
const stories = computed(() => props.home.stories.filter(story => !story.to.startsWith('/portfolio/') || published?.value.has(story.to.slice(11))))
const question = ref('')
const build = ref(0)
const questions = computed(() => [...new Set([...(props.sent ? [props.sent] : []), testQuestion, buildQuestion, props.home.passages[0]!.question])].slice(0, 4))
const route = computed(() => ['Assistant', 'MCP server', { builds: 'Azure DevOps', documents: 'Documents', signals: 'Test data' }[lookup.tool], 'MCP server', 'Assistant'])
const reply = computed(() => {
  if (lookup.tool === 'builds') return { text: props.home.builds[build.value]?.answer ?? '', source: 'Source: sample build record', known: true }
  if (lookup.tool === 'signals') return { text: '', source: '', known: true }
  const { best } = retrieve(question.value, props.home.passages)
  return best ? { text: best.text, source: `Source: “${best.title}” in the sample guide`, known: true }
    : { text: 'No document matches, so the assistant does not guess.', source: 'Try a question about rollbacks, builds or tests.', known: false }
})
function send(text: string) {
  question.value = text
  const tool = chooseTool(text)
  journey.ask(tool)
  const found = tool !== 'documents' || !!retrieve(text, props.home.passages).best
  Object.assign(journey.deeds, { question: text, answeredBy: found ? 'Answered from ' + { builds: 'a build record', documents: 'a document', signals: 'test data' }[tool] : 'No document matched' })
}
/** The 3D tools use the same questions as the buttons. */
function useTool(index: number) { send([buildQuestion, props.home.passages[0]!.question, testQuestion][index]!) }
defineExpose({ useTool })
// The question typed at the start is answered when the visitor arrives here.
watch(journey.current, name => { if (name === 'ai' && props.sent && question.value !== props.sent && !lookup.asked) send(props.sent) })
watch(() => props.sent, () => { lookup.asked = 0; lookup.position = 0; question.value = '' })
</script>
