<template>
  <div>
    <h1 class="admin-title">Site editor</h1>
    <p v-if="error" class="admin-alert-error" role="alert">Unable to load revisions. Check the homepage migration and your session.</p>
    <form v-else novalidate @submit.prevent="publish">
      <AdminDraftShelf scope="home" :value="draft" @restore="restoreDraft" />
      <AdminLayoutEditor :layout="draft.layout" />
      <section class="admin-card">
        <h2>Introduction</h2>
        <p><NuxtLink to="/admin/personal">Edit name, role and introduction →</NuxtLink></p>
        <button type="button" class="admin-btn admin-btn-secondary" :disabled="draft.technologies.length >= 6" @click="draft.technologies.push('')">Add technology</button>
        <div class="tech">
          <div v-for="(_, i) in draft.technologies" :key="i">
            <label :for="'tech-' + i">Technology {{ i + 1 }}</label>
            <input :id="'tech-' + i" v-model="draft.technologies[i]" class="admin-input" maxlength="28" required />
            <button type="button" class="remove" :aria-label="'Remove technology ' + (i+1)" :disabled="draft.technologies.length <= 1" @click="draft.technologies.splice(i,1)">Remove</button>
          </div>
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
        <button v-if="key !== 'passages'" type="button" class="admin-btn admin-btn-secondary" :disabled="rows(key).length >= 9" @click="addRow(key)">Add entry</button>
        <fieldset v-for="(row, i) in rows(key)" :key="i">
          <legend>{{ labels[key] }} · {{ i + 1 }}</legend>
          <div class="order">
            <button type="button" :disabled="!i" @click="moveRow(key,i,-1)">Move up</button>
            <button type="button" :disabled="i === rows(key).length - 1" @click="moveRow(key,i,1)">Move down</button>
            <button v-if="key !== 'passages'" type="button" :disabled="rows(key).length <= 1" @click="rows(key).splice(i,1)">Remove</button>
          </div>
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
        <button type="button" class="admin-btn admin-btn-secondary" :disabled="busy" ref="previewButton" :aria-expanded="preview" @click="togglePreview">{{ preview ? 'Close preview' : 'Preview' }}</button>
        <button type="submit" class="admin-btn admin-btn-primary" :disabled="!dirty || busy">{{ busy ? 'Publishing…' : 'Publish changes' }}</button>
      </div>
      <section v-if="preview" class="sample" tabindex="-1" ref="sample">
        <h2>Content outline</h2>
        <button type="button" class="admin-btn admin-btn-secondary" @click="togglePreview">Return to editor</button>
        <p>{{ draft.technologies.join(' · ') }}</p>
        <article v-for="key in groupKeys" :key="key">
          <h3>{{ groupNames[key] }}</h3>
          <p>{{ visible(draft.layout,key).join(' → ') }}</p>
        </article>
        <article v-for="key in collections" :key="key">
          <h3>{{ labels[key] }}</h3>
          <p v-for="(item,i) in rows(key)" :key="i">{{ Object.values(item).join(' · ') }}</p>
        </article>
      </section>
    </form>
  </div>
</template>

<script setup lang="ts">
import { initialLayout, visible, groupKeys, groupNames } from '#shared/layout'
import { collections, defaults, validHome, type Homepage } from '#shared/home'
definePageMeta({ layout: 'admin' })
useHead({ title: 'Site editor · DK Studio' })
const { data: history, error, refresh } = await useFetch('/api/admin/home')
const revision = computed(() => history.value?.[0]?.revision ?? 0)
const saved = computed(() => history.value?.[0]?.content ?? defaults)
const copy = (data: Homepage): Required<Homepage> =>
  JSON.parse(JSON.stringify({ layout:initialLayout(data), seo: { title: '', description: '', image: '' }, ...data }))
const draft = ref(copy(saved.value))
const busy = ref(false)
const preview = ref(false)
const sample = ref<HTMLElement>()
const previewButton = ref<HTMLButtonElement>()
async function togglePreview() {
  preview.value = !preview.value
  await nextTick()
  const target = preview.value ? sample.value : previewButton.value
  target?.focus({preventScroll:true})
  target?.scrollIntoView({block:'start'})
}
const status = ref('')
const dirty = computed(() => JSON.stringify(draft.value) !== JSON.stringify(copy(saved.value)))
const labels = { impact: 'Engineering impact', stories: 'Applied AI', expertise: 'Expertise', passages: 'Search samples', builds: 'Build examples' }
const longFields = ['detail','description','answer','text']
const rows = (key: keyof typeof labels): Record<string, string>[] => draft.value[key]

function addRow(key: keyof typeof labels) {
  rows(key).push(Object.fromEntries(Object.keys(defaults[key][0]!).map(name => [name, ''])))
}
function moveRow(key: keyof typeof labels, index: number, amount: number) {
  const list = rows(key)
  list.splice(index + amount, 0, ...list.splice(index, 1))
}
function restoreDraft(data: Record<string,unknown>) {
  if (validHome(data, true)) draft.value = copy(data)
  else status.value = 'This draft needs a valid homepage structure. Check the saved fields.'
}
function load(content: Homepage) {
  if (!dirty.value || confirm('Replace unpublished edits with this revision?')) draft.value = copy(content)
}
watch(draft, () => { status.value = '' }, { deep: true, flush: 'sync' })
onBeforeRouteLeave(() => !dirty.value || confirm('Leave without publishing your changes?'))
function warn(e: BeforeUnloadEvent) {
  if (dirty.value) { e.preventDefault(); e.returnValue = true }
}
onMounted(() => window.addEventListener('beforeunload', warn))
onBeforeUnmount(() => window.removeEventListener('beforeunload', warn))

async function publish() {
  if (!validHome(draft.value)) {
    status.value = 'Check the section fields, site text, links and sharing image before publishing.'
    return
  }
  busy.value = true
  try {
    const legacy:Record<string,string> = {impact:'Impact',ai:'Applied AI',background:'Background'}
    const placement = draft.value.layout.blocks.homepage
    draft.value.sections = placement.order.filter(k=>legacy[k]).map(k=>legacy[k]!)
    draft.value.hidden = placement.hidden.filter(k=>legacy[k]).map(k=>legacy[k]!)
    await $fetch('/api/admin/home', { method: 'PUT', body: { revision: revision.value, content: draft.value } })
    await refresh()
    clearNuxtData('published-home')
    if (!error.value) draft.value = copy(saved.value)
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
.order button, .remove { background: #eef5f3; color: #183f38; border: 1px solid #a4bcb6; border-radius: 8px; padding: 6px 12px; min-width: 44px; min-height: 44px; font-size: 14px; }
.remove { margin-top: 6px; background: #fff; color: #864029; }
.order button:disabled, .remove:disabled { opacity: .55; }
.tech { margin-block: 16px; }
.tech>div { min-width: 0; }
.tech>div:focus-within { border-color: #1f5249; }
.admin-card :focus-visible { outline: 3px solid #107265; outline-offset: 3px; }
.publish { position: sticky; bottom: 8px; border: 1px solid #98b5ab; z-index: 2; }
.sample { scroll-margin-top:80px; background: #101515; color: white; padding: 24px; border-radius: 12px; }
.sample h3 { color: #ff914e; font-size: 1.2rem; }
.sample article { border-top: 1px solid #456; padding-top: 20px; }
.publish { bottom:max(8px,env(safe-area-inset-bottom)); box-shadow:0 4px 16px #122a2721!important; }
.publish span { font-size:14px; }
@media(max-width:550px){ .publish { display:grid; grid-template-columns:auto 1fr; gap:6px; padding:10px!important; } .publish span { grid-column:1/-1; } .publish .admin-btn { padding-inline:8px; } }
</style>
