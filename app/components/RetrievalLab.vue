<template>
  <div class="lab">
    <form method="dialog" @submit.prevent="closeKeyboard(); search(text)">
      <label for="lab-question">Ask the sample guide</label>
      <div><input id="lab-question" v-model="text" type="search" maxlength="120" autocomplete="off" /><button type="submit">Search</button></div>
    </form>
    <p class="tries">Try <template v-for="(item, i) in samples" :key="item"><button type="button" @click="search(item)">{{ item }}</button>{{ i < samples.length - 1 ? ', ' : '' }}</template></p>
    <ol>
      <li v-for="item in found.matches" :key="item.title" :class="{ best: item.title === found.best?.title }">
        <b>{{ item.title }}</b><meter min="0" max="1" :value="item.score" :aria-label="'Match for ' + item.title" />
        <span>{{ item.overlap.length ? 'Shares: ' + item.overlap.join(', ') : 'No shared words' }}</span>
      </li>
    </ol>
    <p ref="reply" class="reply" role="status"><template v-if="found.best"><span>{{ found.best.text }}</span> <small>Source: {{ found.best.title }}</small></template><template v-else>No passage matches, so there is no answer. Guessing would be worse.</template></p>
    <small>This small demo compares words in your browser. The project compares meaning with embeddings.</small>
  </div>
</template>

<script setup lang="ts">
import { retrieve } from '#shared/retrieval'
const props = defineProps<{ passages: { title: string; question: string; text: string }[] }>()
const text = ref(props.passages[0]!.question)
const early = useEarlyText({ text: '#lab-question' })
onMounted(() => { if (early.text) text.value = early.text })
const asked = ref(text.value)
const samples = computed(() => [props.passages[1]!.question, 'What is the weather?'])
const found = computed(() => retrieve(asked.value, props.passages))
const reply = ref<HTMLElement>()
function search(question: string) { text.value = asked.value = question; reveal(reply.value) }
</script>

<style scoped>
.lab { color-scheme: light; padding: 22px; border-radius: 12px; background: var(--paper); color: #14201e; margin-top: 18px; }
label { display: block; font-weight: 600; margin-bottom: 8px; }
form div { display: flex; border: 1.5px solid #14201e; border-radius: 9px; padding: 4px; }
input { flex: 1; min-width: 0; border: 0; background: none; font: inherit; color: inherit; padding: 0 12px; }
input:focus { outline: none; }
form div:focus-within { outline: 3px solid var(--brand-deep); outline-offset: 2px; }
form button { min-height: 44px; padding: 0 16px; border: 2px solid var(--brand-line); border-radius: 6px; background: var(--brand); color: #1a0f07; font: inherit; font-weight: 650; cursor: pointer; }
form button:hover { background: var(--brand-light); }
.lab p { color: inherit; font-size: 1rem; margin: 12px 0 0; }
.tries button { border: 0; background: none; padding: 8px 0; text-align: left; font: inherit; font-weight: 600; text-decoration: underline; text-underline-offset: 4px; cursor: pointer; color: #14201e; }
.tries button:hover { text-decoration-thickness: 2px; }
ol { list-style: none; margin: 14px 0 0; padding: 0; }
li { display: grid; grid-template-columns: 1fr 1.2fr; gap: 2px 14px; align-items: center; padding: 10px 0; border-top: 1px solid #d3d0c6; }
li span { grid-column: 1 / -1; font-size: .875rem; color: #4c5753; }
meter { width: 100%; height: 12px; }
meter::-webkit-meter-bar { background: #e3e0d6; border: 0; border-radius: 4px; height: 12px; }
meter::-webkit-meter-optimum-value { background: #6d7a75; border-radius: 4px; }
.best meter::-webkit-meter-optimum-value { background: var(--brand-deep); }
meter::-moz-meter-bar { background: #6d7a75; }
.lab .reply { scroll-margin-block: 24px; padding: 14px 16px; background: #ece8dc; border-radius: 8px; font-weight: 600; }
.reply small { display: block; font-weight: 450; }
.lab small { color: #4c5753; font-size: .875rem; }
.lab > small { display: block; margin-top: 14px; }
@media (max-width: 599px) { .lab { padding: 18px 14px; } input { padding: 0 8px; } form button { padding: 0 11px; } }
@media (scripting: none) { form, .tries { display: none; } }
</style>
