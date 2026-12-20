<template>
  <div>
    <h1 class="admin-title">Homepage</h1>
    <p v-if="error" class="admin-alert-error" role="alert">Unable to load revisions. Check the homepage migration and your session.</p>
    <form v-else novalidate @submit.prevent="publish">
      <section class="admin-card">
        <h2>Introduction</h2>
        <p><NuxtLink to="/admin/personal">Edit name, role and introduction →</NuxtLink></p>
        <div class="tech">
          <label v-for="(_, i) in draft.technologies" :key="i">Technology {{ i + 1 }}
            <input v-model="draft.technologies[i]" class="admin-input" maxlength="28" required />
          </label>
        </div>
        <h2>Section order</h2>
        <div v-for="(name, i) in draft.sections" :key="name" class="order">
          <label><input type="checkbox" :checked="!draft.hidden.includes(name)" @change="toggle(name)" /> {{ name }}</label>
          <button type="button" :disabled="!i" :aria-label="'Move ' + name + ' up'" @click="move(i, -1)">↑</button>
          <button type="button" :disabled="i === draft.sections.length - 1" :aria-label="'Move ' + name + ' down'" @click="move(i, 1)">↓</button>
        </div>
      </section>
      <details class="admin-card">
        <summary>Search and sharing</summary>
        <p>Leave fields empty to use your profile and the DK share card.</p>
        <label>Page title<input v-model="draft.seo.title" class="admin-input" maxlength="80" /></label>
        <label>Page description<textarea v-model="draft.seo.description" class="admin-input" rows="3" maxlength="180" /></label>
        <label>Share image path<input v-model="draft.seo.image" placeholder="/img/dk-share.png" class="admin-input" maxlength="256" /></label>
        <img class="share" v-if="validHome(draft)" :src="draft.seo.image || '/img/dk-share.png'" loading="lazy" alt="Homepage share preview" />
      </details>
      <details v-for="key in collections" :key="key" class="admin-card">
        <summary>{{ labels[key] }}</summary>
        <p v-if="key === 'expertise' || key === 'stories'">Use /about, /portfolio or /portfolio/project-slug for links. Expertise also supports role:Job title.</p>
        <p v-if="key === 'passages' || key === 'builds'">Use fictional examples only. Published text is public.</p>
        <fieldset v-for="(row, i) in rows(key)" :key="i">
          <legend>{{ labels[key] }} · {{ i + 1 }}</legend>
          <label v-for="field in Object.keys(row)" :key="field">{{ field === 'to' ? 'Destination' : field }}
            <textarea v-if="longFields.includes(field)" v-model="row[field]" class="admin-input" rows="3" maxlength="450" required />
            <input v-else v-model="row[field]" class="admin-input" maxlength="120" required />
          </label>
        </fieldset>
      </details>
      <details class="admin-card">
        <summary>Recent revisions</summary>
        <p v-if="!history?.length">Your first publish will start the history.</p>
        <div v-for="item in history" :key="item.revision" class="revision">
          <span>#{{ item.revision }} · {{ item.author }} · {{ new Date(item.published).toISOString().slice(0, 10) }}</span>
          <button type="button" class="admin-btn admin-btn-secondary" @click="load(item.content)">Load into editor</button>
        </div>
      </details>
      <div class="publish admin-card">
        <span role="status">{{ status || (dirty ? 'Unpublished changes' : 'Revision ' + revision) }}</span>
        <button type="button" class="admin-btn admin-btn-secondary" :disabled="busy" @click="preview = !preview">{{ preview ? 'Close preview' : 'Preview' }}</button>
        <button type="submit" class="admin-btn admin-btn-primary" :disabled="!dirty || busy">{{ busy ? 'Publishing…' : 'Publish changes' }}</button>
      </div>
      <section v-if="preview" class="sample">
        <h2>Content preview</h2>
        <p>{{ draft.technologies.join(' · ') }}</p>
        <template v-for="section in draft.sections" :key="section">
          <article v-if="!draft.hidden.includes(section)">
            <h3>{{ section }}</h3>
            <p v-for="(item, i) in rows(previewKeys[section]!)" :key="i">
              <strong>{{ item.title || item.name }}</strong><br />{{ item.detail || item.description || item.stack }}
            </p>
          </article>
        </template>
      </section>
    </form>
  </div>
</template>

<script setup lang="ts">
import { collections, defaults, validHome, type Homepage } from '#shared/home'
definePageMeta({ layout: 'admin' })
useHead({ title: 'Homepage editor · DK Studio' })
const { data: history, error, refresh } = await useFetch('/api/admin/home')
const revision = computed(() => history.value?.[0]?.revision ?? 0)
const saved = computed(() => history.value?.[0]?.content ?? defaults)
const copy = (data: Homepage): Required<Homepage> =>
  JSON.parse(JSON.stringify({ seo: { title: '', description: '', image: '' }, ...data }))
const draft = ref(copy(saved.value))
const busy = ref(false)
const preview = ref(false)
const status = ref('')
const dirty = computed(() => JSON.stringify(draft.value) !== JSON.stringify(copy(saved.value)))
const labels = { impact: 'Engineering impact', stories: 'Applied AI', expertise: 'Expertise', passages: 'Search samples', builds: 'Build examples' }
const longFields = ['detail','description','answer','text']
const previewKeys: Record<string, keyof typeof labels> = { Impact: 'impact', 'Applied AI': 'stories', Background: 'expertise' }
const rows = (key: keyof typeof labels): Record<string, string>[] => draft.value[key]

function toggle(name: string) {
  const hidden = draft.value.hidden
  draft.value.hidden = hidden.includes(name) ? hidden.filter(s => s !== name) : [...hidden, name]
}
function move(index: number, offset: number) {
  const list = draft.value.sections
  list.splice(index + offset, 0, list.splice(index, 1)[0]!)
}
function load(content: Homepage) {
  if (!dirty.value || confirm('Replace unpublished edits with this revision?')) draft.value = copy(content)
}
watch(draft, () => { status.value = '' }, { deep: true })
onBeforeRouteLeave(() => !dirty.value || confirm('Leave without publishing your changes?'))
function warn(e: BeforeUnloadEvent) {
  if (dirty.value) { e.preventDefault(); e.returnValue = true }
}
onMounted(() => window.addEventListener('beforeunload', warn))
onBeforeUnmount(() => window.removeEventListener('beforeunload', warn))

async function publish() {
  if (!validHome(draft.value)) {
    status.value = 'Check all fields, internal links and share image path before publishing.'
    return
  }
  busy.value = true
  try {
    await $fetch('/api/admin/home', { method: 'PUT', body: { revision: revision.value, content: draft.value } })
    await refresh()
    clearNuxtData('published-home')
    status.value = error.value ? 'Saved. Reload to see the new revision.' : 'Published revision ' + revision.value
  } catch (e) {
    status.value = (e as { statusCode?: number }).statusCode === 409
      ? 'Another revision was published. Copy your edits before reloading.'
      : 'Unable to publish. Your edits are still here.'
  } finally { busy.value = false }
}
</script>

<style scoped>
.share { width: min(420px,100%); border-radius: 12px; }
h2, summary { font-weight: 600; font-size: 1.1rem; }
summary { cursor: pointer; }
fieldset { margin: 18px 0; border-top: 1px solid #ddd; }
legend { font-size: .95rem; padding-top: 18px; color: #275d54; }
label { display: block; font-size: .9rem; font-weight: 600; text-transform: capitalize; }
input, textarea { display: block; margin-top: 5px; text-transform: none; }
input[type=checkbox] { display: inline; accent-color: #275d54; }
.tech { display: grid; grid-template-columns: repeat(auto-fit,minmax(min(180px,100%),1fr)); gap: 10px; }
.order, .revision, .publish { display: flex; align-items: center; gap: 10px; padding-block: 10px; flex-wrap: wrap; }
.order label, .publish span, .revision span { margin: 0 auto 0 0; }
.order button { border: 1px solid #aaa; border-radius: 6px; width: 44px; height: 44px; }
.publish { position: sticky; bottom: 8px; border: 1px solid #98b5ab; z-index: 2; }
.sample { background: #101515; color: white; padding: 24px; border-radius: 12px; }
.sample h3 { color: #ff914e; font-size: 1.2rem; }
.sample article { border-top: 1px solid #456; padding-top: 20px; }
</style>
