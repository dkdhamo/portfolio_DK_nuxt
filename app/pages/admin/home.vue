<template>
  <div>
    <h1 class="admin-title">Site editor</h1>
    <p v-if="error" class="admin-alert-error" role="alert">The site content could not be loaded. Reload the page and check that you are signed in.</p>
    <form v-else novalidate @submit.prevent="publish">
      <AdminDraftShelf scope="home" :value="draft" @restore="restoreDraft" />
      <AdminLayoutEditor :layout="draft.layout" />
      <AdminSceneList :home="draft" :projects="projects ?? []" />
      <section class="admin-card">
        <h2>Introduction</h2>
        <p><NuxtLink to="/admin/personal">Edit name, role and introduction →</NuxtLink></p>
        <p>The first screen lists these technologies. The shortest name is also the example question in the field there.</p>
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
        <p>Leave fields empty to use your profile and the DK share cards.</p>
        <label>Page title<input v-model="draft.seo.title" class="admin-input" maxlength="80" /></label>
        <label>Page description<textarea v-model="draft.seo.description" class="admin-input" rows="3" maxlength="180" /></label>
        <AdminImageField v-model="draft.seo.image" label="Share image" hint="for Home, About, Projects and Contact. Empty uses the DK share cards, which say “full-stack software engineer” and “Chennai”" />
        <fieldset v-for="(name, key) in seoPages" :key="key">
          <legend>{{ name }} page</legend>
          <label>Page title<input v-model="draft.pages[key].title" class="admin-input" maxlength="80" /></label>
          <label>Page description<textarea v-model="draft.pages[key].description" class="admin-input" rows="2" maxlength="180" /></label>
        </fieldset>
        <p>Each project has its own title and description in <NuxtLink to="/admin/projects">Projects</NuxtLink>.</p>
      </details>
      <section class="admin-card">
        <h2>Colours</h2>
        <p>The accent marks the visitor's request and everything they can press, also in 3D and in still pictures. The page background also colours every section, so choose a dark one you like. Pictures for shared links keep their colours until you run <code>scripts/share.mjs</code>.</p>
        <div class="presets">
          <button v-for="(preset, name) in themePresets" :key="name" type="button" :aria-pressed="same(preset)" @click="draft.theme = { ...preset }">
            <i :style="{ background: `linear-gradient(90deg, ${preset.accent} 50%, ${preset.background} 50%)` }" />{{ name }}</button>
        </div>
        <div class="tech">
          <label>Accent<input v-model="draft.theme.accent" type="color" class="admin-input" /></label>
          <label>Page background<input v-model="draft.theme.background" type="color" class="admin-input" /></label>
        </div>
        <p v-for="problem in themeProblems(draft.theme)" :key="problem" class="admin-alert-error" role="alert">{{ problem }}</p>
      </section>
      <section class="admin-card">
        <h2>Extra links</h2>
        <p>Shown next to LinkedIn and GitHub on the homepage, About, Contact and in the footer. Those two are in <NuxtLink to="/admin/personal">Profile</NuxtLink>.</p>
        <fieldset v-for="(link, i) in draft.links" :key="i">
          <legend>Link {{ i + 1 }}</legend>
          <div class="order">
            <button type="button" :disabled="!i" @click="swap(i, -1)">Move up</button>
            <button type="button" :disabled="i === draft.links.length - 1" @click="swap(i, 1)">Move down</button>
            <button type="button" @click="draft.links.splice(i, 1)">Remove</button>
          </div>
          <div class="tech">
            <label>Name<input v-model.trim="link.label" class="admin-input" maxlength="30" /></label>
            <label>Address<input v-model.trim="link.url" class="admin-input" maxlength="500" placeholder="https://" /></label>
          </div>
        </fieldset>
        <button type="button" class="admin-btn admin-btn-secondary" :disabled="draft.links.length >= maxLinks" @click="draft.links.push({ label: '', url: '' })">Add link</button>
      </section>
      <details v-for="key in stopKeys" :key="key" class="admin-card">
        <summary>Stop: {{ draft.stops[key].label || key }}</summary>
        <label>Name in the progress bar<input v-model="draft.stops[key].label" class="admin-input" maxlength="16" required /></label>
        <label>Heading<input v-model="draft.stops[key].title" class="admin-input" maxlength="90" required /></label>
        <label>Text<textarea v-model="draft.stops[key].detail" class="admin-input" rows="4" maxlength="450" required /></label>
        <label>Small print (optional)<input v-model="draft.stops[key].note" class="admin-input" maxlength="200" /></label>
        <label>Case study behind this stop<select v-model="draft.stops[key].project" class="admin-input"><option value="">None</option><option v-for="item in projects ?? []" :key="item.slug" :value="item.slug">{{ item.title }}</option></select></label>
        <div v-if="key === 'search'" class="tech">
          <label>Old limit (values)<input v-model.number="draft.world.limit" type="number" min="1000" max="1000000" class="admin-input" /></label>
          <label>Largest search now (values)<input v-model.number="draft.world.values" type="number" min="2000" max="1000000000" class="admin-input" /></label>
        </div>
        <div v-if="key === 'tests'" class="tech">
          <label>People in the live exam<input v-model.number="draft.world.people" type="number" min="100" :max="mostPeople" class="admin-input" /></label>
          <label>Users in the load test<input v-model.number="draft.world.tested" type="number" min="100" :max="mostPeople" class="admin-input" /></label>
        </div>
      </details>
      <section class="admin-card">
        <h2>3D scenes</h2>
        <label class="check"><input v-model="draft.world.enabled" type="checkbox" /> Show the 3D world. When this is off, visitors see still pictures of each scene.</label>
        <label class="check"><input v-model="draft.world.idleMotion" type="checkbox" /> Let models move gently while nobody touches them.</label>
      </section>
      <details v-for="key in collections" :key="key" class="admin-card">
        <summary>{{ labels[key] }}</summary>
        <p v-if="key === 'stories'">Links under the AI stop. Use /about, /portfolio or /portfolio/project-slug.</p>
        <p v-if="['passages', 'builds', 'findings'].includes(key)">Use fictional examples only. Published text is public.</p>
        <button v-if="key !== 'passages'" type="button" class="admin-btn admin-btn-secondary" :disabled="rows(key).length >= 9" @click="addRow(key)">Add entry</button>
        <fieldset v-for="(row, i) in rows(key)" :key="i">
          <legend>{{ labels[key] }} · {{ i + 1 }}</legend>
          <div class="order">
            <button type="button" :disabled="!i" @click="moveRow(key,i,-1)">Move up</button>
            <button type="button" :disabled="i === rows(key).length - 1" @click="moveRow(key,i,1)">Move down</button>
            <button v-if="key !== 'passages'" type="button" :disabled="rows(key).length <= 1" @click="rows(key).splice(i,1)">Remove</button>
          </div>
          <label v-for="field in Object.keys(row)" :key="field">{{ fieldLabels[field] ?? field }}
            <textarea v-if="longFields.includes(field)" v-model="row[field]" class="admin-input" rows="3" maxlength="450" required />
            <input v-else v-model="row[field]" class="admin-input" maxlength="120" required />
          </label>
        </fieldset>
      </details>
      <details class="admin-card">
        <summary>Recent revisions</summary>
        <p v-if="!history?.length">Your first publish will start the history.</p>
        <div v-for="item in history" :key="item.revision" class="revision">
          <span>#{{ item.revision }} · {{ item.author }} · {{ atHome(item.published) }}</span>
          <button type="button" class="admin-btn admin-btn-secondary" @click="load(item.content)">Load into editor</button>
        </div>
      </details>
      <div class="dock">
        <div v-if="problems.length" class="admin-alert-error problems" role="alert"><p v-for="problem in problems" :key="problem">{{ problem }}</p></div>
        <div class="publish admin-card">
          <span role="status">{{ status || (dirty ? 'Unpublished changes' : 'Revision ' + revision) }}</span>
          <button type="button" class="admin-btn admin-btn-secondary" :disabled="busy" :aria-expanded="preview" @click="preview = !preview">{{ preview ? 'Close preview' : 'Preview' }}</button>
          <button type="submit" class="admin-btn admin-btn-primary" :disabled="!dirty || busy">{{ busy ? 'Publishing…' : 'Publish changes' }}</button>
        </div>
      </div>
      <AdminSitePreview v-if="preview" :path="page" :content="{ 'published-home': shown }">
        <select v-model="page" class="admin-input page" aria-label="Page to preview"><option value="/">Home</option><option value="/about">About</option><option value="/portfolio">Projects</option><option value="/contact">Contact</option></select>
      </AdminSitePreview>
    </form>
  </div>
</template>

<script setup lang="ts">
import { mostPeople, stopKeys } from '#shared/journey'
import { atHome } from '#shared/time'
import { collections, defaults, homeProblems, upgradeHome, validHome, type Homepage } from '#shared/home'
import { maxLinks, seoPages, themePresets, themeProblems, type Theme } from '#shared/site'
definePageMeta({ layout: 'admin' })
useHead({ title: 'Site editor · DK Studio' })
// The public list may be some minutes old. This one has a project as soon as it is saved.
const { data: projects } = await useFetch('/api/admin/projects', { key: 'editor-projects', transform: list => list.filter(project => project.active).map(({ slug, title }) => ({ slug, title })) })
const { data: history, error, refresh } = await useFetch('/api/admin/home')
const revision = computed(() => history.value?.[0]?.revision ?? 0)
const saved = computed(() => history.value?.[0]?.content ?? {})
// Older revisions are brought up to the current structure before editing.
const copy = (data: unknown): Required<Homepage> =>
  ({ seo: { title: '', description: '', image: '' }, ...JSON.parse(JSON.stringify(upgradeHome(data))) })
const draft = ref(copy(saved.value))
const busy = ref(false)
const preview = ref(false)
const page = ref('/')
/** The preview keeps the last state it can draw while a colour or number is half typed. */
const shown = shallowRef<Homepage>(draft.value)
watch(draft, value => { if (validHome(value, true)) shown.value = JSON.parse(JSON.stringify(value)) }, { deep: true, immediate: true })
const problems = ref<string[]>([])
const same = (theme: Theme) => theme.accent === draft.value.theme.accent && theme.background === draft.value.theme.background
function swap(index: number, step: number) {
  const list = draft.value.links
  list.splice(index + step, 0, ...list.splice(index, 1))
}
const status = ref('')
const dirty = computed(() => JSON.stringify(draft.value) !== JSON.stringify(copy(saved.value)))
const labels = { stories: 'AI project links', expertise: 'Skills summary', passages: 'Sample documents the assistant reads', builds: 'Sample build records', findings: 'Sample load test findings' }
const fieldLabels: Record<string, string> = { to: 'Destination', link: 'Link text', name: 'Skill area', stack: 'Technologies', state: 'Build state', source: 'Found in' }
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
  const upgraded = copy(data)
  if (validHome(upgraded, true)) draft.value = upgraded
  else status.value = 'This draft needs a valid homepage structure. Check the saved fields.'
}
function load(content: Homepage) {
  if (!dirty.value || confirm('Replace unpublished edits with this revision?')) draft.value = copy(content)
}
watch(draft, () => { status.value = ''; problems.value = [] }, { deep: true, flush: 'sync' })
useUnsaved(dirty)

async function publish() {
  problems.value = homeProblems(draft.value)
  if (problems.value.length) {
    status.value = 'Not published yet. See the notes above.'
    return
  }
  busy.value = true
  try {
    await $fetch('/api/admin/home', { method: 'PUT', body: { revision: revision.value, content: draft.value } })
    await refresh()
    await refreshNuxtData('published-home')
    if (!error.value) draft.value = copy(saved.value)
    status.value = error.value ? 'Saved. Reload to see the new revision.' : 'Published revision ' + revision.value
  } catch (e) {
    const { statusCode, data } = e as { statusCode?: number; data?: { data?: { problems?: string[] } } }
    problems.value = data?.data?.problems ?? []
    status.value = statusCode === 401 ? 'You are signed out. Sign in again in another tab, then retry.' : statusCode === 409
      ? 'Another revision was published. Copy your edits before reloading.'
      : 'Unable to publish. Your edits are still here.'
  } finally { busy.value = false }
}
</script>

<style scoped>
.presets { display: flex; flex-wrap: wrap; gap: 8px; margin-block: 12px; }
.presets button { display: flex; align-items: center; gap: 10px; border: 1px solid #a4bcb6; border-radius: 9px; background: #fff; padding: 6px 14px 6px 8px; font-weight: 600; color: #183f38; }
.presets [aria-pressed=true] { outline: 3px solid #137e70; }
.presets i { width: 44px; height: 28px; border-radius: 6px; }
[type=color] { height: 48px; padding: 4px; }
.page { width: auto; margin: 0; }
.admin-alert-error p { margin: 0; }
h2, summary { font-weight: 600; font-size: 1.1rem; }
summary { cursor: pointer; }
fieldset { margin: 18px 0; border-top: 1px solid #ddd; }
legend { font-size: .95rem; padding-top: 18px; color: #275d54; }
label { display: block; font-size: .9rem; font-weight: 600; }
label::first-letter { text-transform: uppercase; }
input, textarea { display: block; margin-top: 5px; text-transform: none; }
input[type=checkbox] { display: inline; accent-color: #275d54; width: 20px; height: 20px; flex: none; margin: 0; }
.check { display: flex; gap: 12px; align-items: center; min-height: 44px; text-transform: none; }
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
/* What stops a publish is listed right above the button. */
.dock { position: sticky; bottom: max(8px, env(safe-area-inset-bottom)); z-index: 2; }
.problems { max-height: 40vh; overflow-y: auto; margin-bottom: 8px; box-shadow: 0 6px 22px #132e2640; }
.publish { border: 1px solid #98b5ab; }
.publish { box-shadow:0 4px 16px #122a2721!important; }
.publish span { font-size:14px; }
@media(max-width:550px){ .publish { display:grid; grid-template-columns:auto 1fr; gap:6px; padding:10px!important; } .publish span { grid-column:1/-1; } .publish .admin-btn { padding-inline:8px; } }
</style>
