<template>
  <section>
    <h1 class="admin-title">Resume</h1>
    <AdminNotice :studio="studio" />
    <p v-if="lost || filesLost" class="admin-alert-error" role="alert">Your resumes could not be loaded. Reload the page and check that you are signed in.</p>
    <template v-else>
      <div class="admin-card">
        <h2>What visitors download now</h2>
        <p><strong>{{ name(current) }}</strong></p>
        <a :href="current" target="_blank" rel="noopener" class="admin-btn admin-btn-secondary">Open it ↗</a>
      </div>
      <form class="admin-card" novalidate @submit.prevent="upload">
        <h2>Upload a new resume</h2>
        <p v-if="!library?.ready" class="admin-alert-error">Uploads need one database update first. Review and run migrations/studio-library.sql. Until then you can use a link below.</p>
        <p>A PDF up to 3 MB. Check that it has no private details, because anyone can download it.</p>
        <label>PDF file<input ref="picker" type="file" accept="application/pdf,.pdf" class="admin-input" :disabled="!library?.ready" /></label>
        <button class="admin-btn admin-btn-primary" :disabled="!library?.ready || studio.busy.value">{{ studio.busy.value ? 'Working…' : 'Upload and use' }}</button>
      </form>
      <div class="admin-card">
        <h2>Your resumes</h2>
        <p>Visitors can open only the one in use. If somebody saved the address of another one, it leads to the one in use.</p>
        <ul>
          <li v-for="file in choices" :key="file.url">
            <span><a :href="file.url" target="_blank" rel="noopener">{{ file.name }}</a><small>{{ file.note }}</small></span>
            <b v-if="file.url === current">In use</b>
            <button v-else type="button" class="admin-btn admin-btn-secondary" :disabled="studio.busy.value" :aria-label="'Use ' + file.name + ', ' + file.note" @click="use(file.url)">Use this one</button>
            <button v-if="file.id && file.url !== current" type="button" class="admin-btn admin-btn-danger" :disabled="studio.busy.value" :aria-label="'Delete ' + file.name + ', ' + file.note" @click="remove(file)">Delete</button>
          </li>
        </ul>
      </div>
      <form class="admin-card" novalidate @submit.prevent="use(link)">
        <h2>Or use a link</h2>
        <label>Address of the PDF<input v-model.trim="link" class="admin-input" maxlength="500" placeholder="https://" /></label>
        <button class="admin-btn admin-btn-secondary" :disabled="studio.busy.value || !link">Use this link</button>
      </form>
    </template>
  </section>
</template>

<script setup lang="ts">
import { dayAt } from '#shared/time'
import { bundledResume, leadsBack, resumeUrl } from '#shared/resume'
import { pdfProblem, resumeLimit, webLink } from '#shared/publishing'

definePageMeta({ layout: 'admin' })
useHead({ title: 'Resume · DK Studio' })
const [{ data, refresh, error: lost }, { data: library, refresh: refreshFiles, error: filesLost }] = await Promise.all([
  useFetch('/api/content/personal'), useFetch('/api/admin/files'),
])
const studio = useStudio()
const picker = ref<HTMLInputElement>()
const link = ref('')
const current = computed(() => resumeUrl(data.value?.info?.cvUrl))
const choices = computed(() => [
  ...(library.value?.files ?? []).map(file => ({
    id: file.id, url: `/api/files/${file.id}.pdf`, name: file.name,
    note: `${Math.max(1, Math.round(file.size / 1024))} KB, uploaded ${dayAt(new Date(file.created))}`,
  })),
  { id: 0, url: bundledResume, name: bundledResume.split('/').pop()!, note: 'Included with the site' },
])
const name = (url: string) => choices.value.find(file => file.url === url)?.name ?? url

const publish = (url: string) => $fetch('/api/content/personal', { method: 'PUT', body: { cvUrl: url } })
async function use(url: string) {
  if (!url || !webLink(url, true)) return studio.report(['Use a full https address.'])
  if (leadsBack(url)) return studio.report(['This address only opens the resume in use now. Enter the address of the PDF itself, or upload the PDF above.'])
  if (await studio.run(() => publish(url), 'Saved. Visitors get this resume within about a minute.')) link.value = ''
  await refresh()
}
async function upload() {
  const file = picker.value?.files?.[0]
  if (!file) return studio.report(['Choose a PDF first.'])
  if (file.size > resumeLimit) return studio.report(['This PDF is larger than 3 MB.'])
  const problem = pdfProblem(new Uint8Array(await file.arrayBuffer()), resumeLimit)
  if (problem) return studio.report([problem])
  if (await studio.run(async () => {
    const { id } = await $fetch<{ id: number }>('/api/admin/files', { method: 'POST', body: { name: file.name.slice(0, 100), data: await readFile(file) } })
    await publish(`/api/files/${id}.pdf`)
  }, 'Uploaded. Visitors get this resume within about a minute.')) picker.value!.value = ''
  await Promise.all([refresh(), refreshFiles()])
}
async function remove(file: { id: number; name: string }) {
  if (!confirm(`Delete “${file.name}” for good?`)) return
  await studio.run(() => $fetch(`/api/admin/files/${file.id}`, { method: 'DELETE' }), `Deleted “${file.name}”.`)
  await refreshFiles()
}
</script>
<style scoped>
h2 { font-size: 1.1rem; font-weight: 650; }
label { display: block; font-weight: 600; }
ul { list-style: none; padding: 0; margin: 0; }
li { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding-block: 10px; }
li + li { border-top: 1px solid #dce7e3; }
li span { flex: 1; min-width: 200px; } small { display: block; color: #4d625c; font-size: .875rem; }
b { color: #14522b; background: #dff2e6; padding: 6px 12px; border-radius: 8px; font-weight: 600; }
</style>
