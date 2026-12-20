<template>
  <div>
    <h1 class="admin-title">Portfolio Projects</h1>

    <p role="alert" v-if="issue" class="admin-alert-error">{{ issue }}</p>
    <details class="admin-card">
      <summary style="font-weight:700">Add Project</summary>
      <AdminDraftShelf scope="project-new" :value="newProject" @restore="loadProject(newProject,$event)" />
      <AdminProjectForm :model-value="newProject" @update:model-value="v => Object.assign(newProject, v)" />
      <button @click="addProject" :disabled="adding" class="admin-btn admin-btn-primary mt-2">
        {{ adding ? 'Adding...' : 'Add Project' }}
      </button>
    </details>

    <label class="admin-search">Find projects
      <input type="search" class="admin-input" v-model.trim="search" placeholder="Title, technology or type" />
    </label>
    <p role="status" v-if="search">{{ results.length }} matches</p>
    <div class="admin-card" v-for="project in results" :key="project.id">
      <template v-if="editing === project.id">
        <AdminDraftShelf :scope="'project-' + project.id" :value="editForm" @restore="loadProject(editForm,$event)" />
        <AdminProjectForm :model-value="editForm" @update:model-value="v => Object.assign(editForm, v)" />
        <div class="mt-2">
          <button @click="saveEdit(project.id)" class="admin-btn admin-btn-primary" style="margin-right:8px;">Save</button>
          <button @click="editing = null" class="admin-btn admin-btn-secondary">Cancel</button>
        </div>
      </template>
      <template v-else>
        <div class="project-row">
          <img :src="project.thumbnailUrl" class="project-thumb" :alt="project.title" />
          <div class="project-info">
            <div class="project-title">{{ project.title }}</div>
            <div class="project-meta">{{ project.projectType }} · {{ project.client }}</div>
            <div class="project-tools" style="font-size:12px;color:#888;">{{ project.tools }}</div>
            <a :href="`/portfolio/${project.slug}`" target="_blank" rel="noopener" class="project-slug">/portfolio/{{ project.slug }}</a>
            <div v-if="!project.summary || !project.outcome" class="project-warn">
              Missing {{ [!project.summary && 'summary', !project.outcome && 'outcome'].filter(Boolean).join(' and ') }} — the card will look empty
            </div>
          </div>
          <div class="project-actions">
            <button @click="startEdit(project)" class="admin-btn admin-btn-secondary" style="margin-right:6px;">Edit</button>
            <button @click="deleteProject(project.id)" class="admin-btn admin-btn-danger">Delete</button>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { emptyPresentation } from '#shared/publishing'
import { walkthrough } from '#shared/architecture'
const issue = ref('')
function presentationFor(p: any) {
  return JSON.parse(JSON.stringify({ ...emptyPresentation(), flow: walkthrough(p.slug), ...p.presentation }))
}
function loadProject(form: ReturnType<typeof emptyProject>, p: Record<string,unknown>) {
  Object.assign(form, p, {presentation: presentationFor(p)})
}
definePageMeta({ layout: 'admin' })
useHead({ title: 'Projects – Admin' })

const { data, refresh } = await useFetch('/api/admin/projects')
const search = ref('')
const projectList = computed(() => (data.value as any[]) || [])
const results = computed(() => projectList.value.filter(item => item.id === editing.value ||
  [item.title,item.tools,item.projectType,item.slug].join(' ').toLowerCase().includes(search.value.toLowerCase())))

const emptyProject = () => ({
  slug: '', title: '', projectType: 'Web App', client: '', tools: '', year: '',
  summary: '', problem: '', approach: '', outcome: '',
  previewUrl: '', repoUrl: '', thumbnailUrl: '', imagesRaw: '', sortOrder: 0, active: false, presentation: emptyPresentation(),
})

const newProject = reactive(emptyProject())
const adding = ref(false)
const editing = ref<number | null>(null)
const editForm = reactive(emptyProject())

function toBody(form: any) {
  return {
    ...form,
    images: form.imagesRaw ? form.imagesRaw.split('\n').map((s: string) => s.trim()).filter(Boolean) : [],
  }
}

async function addProject() {
  if (!newProject.title) return
  issue.value = ''
  adding.value = true
  try {
    await $fetch('/api/admin/projects', { method: 'POST', body: toBody(newProject) })
    Object.assign(newProject, emptyProject())
    refresh()
  } catch {
    issue.value = 'Check your project slug, links, image descriptions and walkthrough before saving.'
  } finally {
    adding.value = false
  }
}

function startEdit(p: any) {
  editing.value = p.id
  const imgs = (() => { try { return JSON.parse(p.images) } catch { return [] } })()
  Object.assign(editForm, {
    presentation: presentationFor(p), slug: p.slug, title: p.title, projectType: p.projectType, client: p.client,
    tools: p.tools, year: p.year, summary: p.summary,
    problem: p.problem, approach: p.approach, outcome: p.outcome,
    previewUrl: p.previewUrl, repoUrl: p.repoUrl, thumbnailUrl: p.thumbnailUrl,
    imagesRaw: imgs.join('\n'), sortOrder: p.sortOrder, active: p.active,
  })
}

async function saveEdit(id: number) {
  issue.value = ''
  try {
    await $fetch(`/api/admin/projects/${id}`, { method: 'PUT', body: toBody(editForm) })
  } catch {
    issue.value = 'Unable to save. Check the project fields, links and walkthrough.'
    return
  }
  editing.value = null
  refresh()
}

async function deleteProject(id: number) {
  if (!confirm('Delete this project?')) return
  await $fetch(`/api/admin/projects/${id}`, { method: 'DELETE' })
  refresh()
}
</script>

<style scoped>
.project-row { display: flex; align-items: center; gap: 16px; }
.project-thumb { width: 80px; height: 60px; object-fit: cover; border-radius: 6px; background: #eee; flex-shrink: 0; }
.project-info { flex: 1; min-width: 0; }
.project-title { font-size: 15px; font-weight: 700; color: #1a1a2e; }
.project-meta { font-size: 13px; color: #666; margin-top: 2px; }
.project-slug { display: inline-block; font-size: 12px; color: #4a6cf7; margin-top: 4px; }
.project-warn { font-size: 12px; color: #b45309; margin-top: 4px; }
.project-actions { flex-shrink: 0; }

@media (max-width: 480px) {
  /* Thumbnail + multi-line title + Edit/Delete were all fighting for width
     in one centered row — wrap the actions onto their own row below. */
  .project-row { flex-wrap: wrap; }
  .project-thumb { width: 64px; height: 48px; }
  .project-actions { flex-basis: 100%; display: flex; gap: 8px; margin-top: 4px; }
}
</style>
