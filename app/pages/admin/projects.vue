<template>
  <section>
    <h1 class="admin-title">Projects</h1>
    <p>This is the order on the homepage and the Projects page. The first six also appear on the homepage.</p>
    <AdminNotice v-if="!editing" :studio="studio" />
    <p v-if="error" role="alert" class="admin-alert-error">Projects could not be loaded. Reload the page and check that you are signed in.</p>
    <button v-if="!editing" type="button" class="admin-btn admin-btn-primary add" @click="open()">Add project</button>

    <div v-if="editing" class="admin-card">
      <h2>{{ editing === 'new' ? 'New project' : 'Edit ' + original.title }}</h2>
      <AdminDraftShelf :scope="'project-' + editing" :value="form" @restore="value => load(value)" />
      <AdminProjectForm :model-value="form" @update:model-value="value => Object.assign(form, value)" />
      <div class="dock">
        <AdminNotice :studio="studio" />
        <div class="save">
          <span>{{ dirty ? 'Unsaved changes' : 'Nothing to save yet' }}</span>
          <button type="button" class="admin-btn admin-btn-secondary" @click="close">Close</button>
          <button type="button" class="admin-btn admin-btn-secondary" :disabled="!host" :aria-expanded="preview" @click="preview = !preview">{{ preview ? 'Close preview' : 'Preview' }}</button>
          <button type="button" class="admin-btn admin-btn-primary" :disabled="!dirty || studio.busy.value" @click="save">{{ studio.busy.value ? 'Saving…' : editing === 'new' ? 'Add project' : 'Save' }}</button>
        </div>
      </div>
      <AdminSitePreview v-if="preview && host" :path="'/portfolio/' + host" :content="{ ['project-' + host]: { ...body(), id: 0, images: JSON.stringify(body().images), next: null } }" />
    </div>

    <ol v-else>
      <li v-for="(project, i) in projects" :key="project.id" class="admin-card" :class="{ target: over === project.id }"
        @dragover.prevent="over = project.id" @dragleave="over = 0" @drop.prevent="drop(i)">
        <span class="grip" draggable="true" title="Drag to reorder" aria-hidden="true" @dragstart="lift($event, i)" @dragend="over = 0">⠿</span>
        <StillPicture class="shape" :name="'model-' + meta(project).model" :width="512" :height="384" :style="{ background: modelSky(meta(project).model) }" />
        <div class="text">
          <strong>{{ project.title }}</strong>
          <span>{{ meta(project).category }}, {{ meta(project).context }}</span>
          <em v-if="!project.active">Hidden from the site</em>
          <a v-else :href="'/portfolio/' + project.slug" target="_blank">View page ↗</a>
          <span v-if="!project.summary || !project.outcome" class="missing">Still empty: {{ [!project.summary && 'summary', !project.outcome && 'outcome'].filter(Boolean).join(' and ') }}</span>
        </div>
        <div class="acts">
          <button type="button" class="admin-btn admin-btn-secondary" :disabled="!i || studio.busy.value" :aria-label="'Move ' + project.title + ' up'" @click="move(i, i - 1)">↑</button>
          <button type="button" class="admin-btn admin-btn-secondary" :disabled="i === projects.length - 1 || studio.busy.value" :aria-label="'Move ' + project.title + ' down'" @click="move(i, i + 1)">↓</button>
          <button type="button" class="admin-btn admin-btn-secondary" :disabled="studio.busy.value" :aria-label="(project.active ? 'Hide ' : 'Show ') + project.title" @click="toggle(project)">{{ project.active ? 'Hide' : 'Show' }}</button>
          <button type="button" class="admin-btn admin-btn-secondary" :aria-label="'Edit ' + project.title" @click="open(project)">Edit</button>
          <button type="button" class="admin-btn admin-btn-danger" :disabled="studio.busy.value" :aria-label="'Delete ' + project.title" @click="remove(project)">Delete</button>
        </div>
      </li>
    </ol>
  </section>
</template>

<script setup lang="ts">
import { emptyPresentation, projectProblems } from '#shared/publishing'
import { walkthrough } from '#shared/architecture'
import { projectMeta } from '#shared/projectMeta'

definePageMeta({ layout: 'admin' })
useHead({ title: 'Projects · DK Studio' })
const { data, refresh, error } = await useFetch('/api/admin/projects')
type Project = NonNullable<typeof data.value>[number]
const projects = computed(() => data.value ?? [])
const meta = (project: Project) => projectMeta(project.slug, project.projectType, project.presentation)
const studio = useStudio()

// ── The list ──
async function change(action: () => Promise<unknown>, done: string) { await studio.run(action, done); await refresh() }
function move(from: number, to: number) {
  if (from === to || studio.busy.value) return
  const next = [...projects.value]
  next.splice(to, 0, ...next.splice(from, 1))
  data.value = next
  change(() => $fetch('/api/admin/projects/order', { method: 'PUT', body: { ids: next.map(project => project.id) } }), 'New order saved.')
}
const over = ref(0)
let held = -1
function lift(event: DragEvent, index: number) { held = index; event.dataTransfer?.setData('text/plain', '') }
function drop(to: number) { over.value = 0; if (held >= 0) move(held, to); held = -1 }
const toggle = (project: Project) => change(() => $fetch(`/api/admin/projects/${project.id}/visibility`, { method: 'PUT', body: { hidden: project.active } }),
  project.active ? `“${project.title}” is hidden from the site.` : `“${project.title}” is on the site.`)
function remove(project: Project) {
  if (confirm(`Delete “${project.title}” and its case study for good?\n\nTo take it off the site and keep it here, choose Hide instead.`))
    change(() => $fetch(`/api/admin/projects/${project.id}`, { method: 'DELETE' }), `Deleted “${project.title}”.`)
}

// ── The editor ──
const fields = { slug: '', title: '', projectType: 'Web App', client: '', tools: '', year: '', summary: '', problem: '', approach: '', outcome: '', previewUrl: '', repoUrl: '', thumbnailUrl: '', imagesRaw: '' }
const empty = () => ({ ...fields, active: false, presentation: emptyPresentation() })
const form = reactive(empty())
const original = reactive(empty())
const editing = ref<number | 'new' | ''>('')
const preview = ref(false)
const dirty = computed(() => !!editing.value && JSON.stringify(form) !== JSON.stringify(original))
/** The preview needs a public page to open. Its content is replaced by the edits. */
const host = computed(() => (projects.value.find(project => project.id === editing.value && project.active) ?? projects.value.find(project => project.active))?.slug)

/** Reads a saved project or an older draft. Anything unknown is left out. */
function read(value: Record<string, any>) {
  const images = (() => { try { return JSON.parse(value.images).join('\n') } catch { return '' } })()
  return {
    ...Object.fromEntries(Object.entries(fields).map(([key, fallback]) => [key, value[key] ?? fallback])),
    imagesRaw: value.imagesRaw ?? images, active: !!value.active,
    presentation: JSON.parse(JSON.stringify({
      ...emptyPresentation(), flow: walkthrough(value.slug, { former: value.presentation?.former }), ...value.presentation,
      // While a new name is typed, the form still knows which project this is.
      former: [value.slug, ...(value.presentation?.former ?? [])].filter(Boolean),
    })),
  } as ReturnType<typeof empty>
}
const load = (value: Record<string, unknown>) => Object.assign(form, read(value))
function open(project?: Project) {
  const start = project ? read(project) : empty()
  Object.assign(form, JSON.parse(JSON.stringify(start)))
  Object.assign(original, JSON.parse(JSON.stringify(start)))
  editing.value = project?.id ?? 'new'
  preview.value = false
  studio.report([])
}
function close() { if (!dirty.value || confirm('Close without saving your changes?')) editing.value = '' }
const body = () => {
  const { imagesRaw, ...rest } = form
  return { ...rest, images: imagesRaw.split('\n').map(url => url.trim()).filter(Boolean) }
}
async function save() {
  const problems = projectProblems(body())
  if (problems.length) return studio.report(problems)
  const id = editing.value
  const ok = await studio.run(() => id === 'new' ? $fetch('/api/admin/projects', { method: 'POST', body: body() }) : $fetch('/api/admin/projects/' + id, { method: 'PUT', body: body() }),
    `Saved “${form.title}”.` + (form.active ? ' The site updates within about a minute.' : ' It is hidden until you choose Show.'))
  if (ok) editing.value = ''
  await refresh()
}
// An old problem should not stay on screen while it is being fixed.
watch(form, () => { if (studio.problems.value.length) studio.report([]) }, { deep: true })
useUnsaved(dirty)
</script>

<style scoped>
h2 { font-size: 1.25rem; font-weight: 650; }
.add { margin-bottom: 16px; }
ol { list-style: none; padding: 0; margin: 0; }
li { display: flex; align-items: center; gap: 16px; }
li.admin-card { margin-bottom: 10px; }
li .shape { width: 104px; height: 84px; border-radius: 10px; flex: none; }
.grip { cursor: grab; color: #6d817b; font-size: 1.25rem; padding: 8px 2px; }
.target { box-shadow: inset 0 4px #137e70 !important; }
.text { flex: 1; min-width: 0; display: grid; gap: 2px; justify-items: start; font-size: .9rem; }
.text strong { font-size: 1.05rem; } .text span { color: #4d625c; }
.text em, .text .missing { color: #82511b; font-style: normal; font-weight: 600; }
.acts { display: flex; flex-wrap: wrap; gap: 6px; justify-content: end; }
/* The answer to Save appears right above the button. */
.dock { position: sticky; bottom: 8px; z-index: 2; }
.save { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; padding: 12px; margin-top: 12px; background: #fff; border: 1px solid #98b5ab; border-radius: 12px; }
.save span { margin-right: auto; }
@media (max-width: 900px) { li { flex-wrap: wrap; } .grip { display: none; } .acts { flex-basis: 100%; justify-content: start; } }
</style>
