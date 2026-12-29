<template>
  <section>
    <h1 class="admin-title">Profile</h1>
    <p v-if="error || !form" class="admin-alert-error" role="alert">Your profile could not be loaded. Reload the page and check that you are signed in.</p>
    <form v-else novalidate @submit.prevent="save">
      <AdminDraftShelf scope="personal" :value="form" @restore="values => Object.assign(form!, pick(values))" />
      <div v-for="part in parts" :key="part.title" class="admin-card">
        <h2>{{ part.title }}</h2>
        <AdminImageField v-if="part.portrait" v-model="form.profileImageUrl" label="Portrait" hint="a square photo works best" />
        <div class="fields">
          <label v-for="field in part.fields" :key="field.key" :class="{ long: field.rows }">{{ field.label }}
            <span v-if="field.hint" class="admin-hint">{{ field.hint }}</span>
            <textarea v-if="field.rows" v-model="form[field.key]" class="admin-input" :rows="field.rows" :maxlength="field.max" />
            <input v-else v-model="form[field.key]" class="admin-input" :type="field.type ?? 'text'" :maxlength="field.max" />
          </label>
        </div>
      </div>
      <div class="dock">
        <AdminNotice :studio="studio" />
        <div class="save admin-card">
          <span>{{ dirty ? 'Unsaved changes' : 'Everything is saved' }}</span>
          <button type="button" class="admin-btn admin-btn-secondary" :aria-expanded="preview" @click="preview = !preview">{{ preview ? 'Close preview' : 'Preview' }}</button>
          <button class="admin-btn admin-btn-primary" :disabled="!dirty || studio.busy.value">{{ studio.busy.value ? 'Saving…' : 'Save profile' }}</button>
        </div>
      </div>
      <AdminSitePreview v-if="preview" :path="page" :content="{ personal: { info: form, highlights: shown } }">
        <select v-model="page" class="admin-input" aria-label="Page to preview"><option value="/">Home</option><option value="/about">About</option><option value="/contact">Contact</option></select>
      </AdminSitePreview>
    </form>
    <h2 class="next">Selected impact</h2>
    <p>Short results shown next to your bio on the About page. Use figures you can stand behind.</p>
    <AdminEntryList kind="highlights" noun="result" title-key="value" :detail="row => row.label" :fields="[
      { key: 'value', label: 'Value', hint: 'for example 30+ components', max: 100 },
      { key: 'label', label: 'What it means', max: 160 },
    ]" />
  </section>
</template>

<script setup lang="ts">
import { profileProblems } from '#shared/publishing'
import { validIntroPatch } from '#shared/intro'
definePageMeta({ layout: 'admin' })
useHead({ title: 'Profile · DK Studio' })

type Field = { key: string; label: string; hint?: string; max: number; rows?: number; type?: string }
const parts: { title: string; portrait?: boolean; fields: Field[] }[] = [
  { title: 'Who you are', portrait: true, fields: [
    { key: 'firstName', label: 'First name', max: 80 }, { key: 'lastName', label: 'Last name', max: 80 },
    { key: 'title', label: 'Role', hint: 'one role, without commas', max: 100 },
    { key: 'currentRole', label: 'Current role', hint: 'above the bio on About', max: 300 },
    { key: 'focus', label: 'Focus', hint: 'introduction on the homepage and About', max: 280, rows: 3 },
    { key: 'bio', label: 'Bio', hint: 'on About. An empty line starts a new paragraph', max: 5000, rows: 6 },
  ] },
  { title: 'Contact details', fields: [
    { key: 'contactEmail', label: 'Public email', hint: 'homepage and Contact', max: 254, type: 'email' },
    { key: 'email', label: 'Second email', hint: 'used only when the public one is empty', max: 254, type: 'email' },
    { key: 'phone', label: 'Phone', hint: 'public, leave empty to hide it', max: 60 }, { key: 'city', label: 'City', max: 150 },
  ] },
  { title: 'Profiles', fields: [
    { key: 'linkedinUrl', label: 'LinkedIn', hint: 'leave empty to hide it', max: 500 }, { key: 'githubUrl', label: 'GitHub', hint: 'leave empty to hide it', max: 500 },
  ] },
]
const keys = ['profileImageUrl', ...parts.flatMap(part => part.fields.map(field => field.key))]
const { data, refresh, error } = await useFetch('/api/admin/personal')
const shown = computed(() => data.value?.highlights ?? [])
const saved = computed(() => (data.value?.info ?? {}) as Record<string, unknown>)
const pick = (values: Record<string, unknown>) => Object.fromEntries(keys.map(key => [key, String(values[key] ?? '')]))
const form = ref<Record<string, string> | null>(data.value?.info ? pick(saved.value) : null)
const changes = computed(() => Object.fromEntries(Object.entries(form.value ?? {}).filter(([key, value]) => value !== (saved.value[key] ?? ''))))
const dirty = computed(() => Object.keys(changes.value).length > 0)
const studio = useStudio()
const preview = ref(false)
const page = ref('/about')

async function save() {
  const problems = profileProblems(changes.value)
  if (!form.value!.firstName!.trim()) problems.push('First name: this is required.')
  if (!form.value!.title!.trim()) problems.push('Role: this is required.')
  else if (!problems.length && !validIntroPatch(changes.value)) problems.push('Role: use up to 100 characters. Focus: use up to 280 characters.')
  if (problems.length) return studio.report(problems)
  if (await studio.run(() => $fetch('/api/content/personal', { method: 'PUT', body: changes.value }), 'Saved. The site updates within about a minute.')) {
    await refresh()
    form.value = pick(saved.value)
  }
}
// An old problem should not stay on screen while it is being fixed.
watch(form, () => { if (studio.problems.value.length) studio.report([]) }, { deep: true })
useUnsaved(dirty)
</script>
<style scoped>
h2 { font-size: 1.1rem; font-weight: 650; }
.next { margin-top: 36px; font-size: 1.4rem; }
.fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr)); gap: 6px 16px; }
label { font-weight: 600; font-size: .9rem; color: #203d37; } .long { grid-column: 1 / -1; }
.admin-input { display: block; margin-top: 5px; }
/* The answer to Save appears right above the button. */
.dock { position: sticky; bottom: max(8px, env(safe-area-inset-bottom)); z-index: 2; }
.save { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.save span { margin-right: auto; }
.site-preview select { width: auto; margin: 0; }
</style>
