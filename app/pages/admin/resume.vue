<template>
  <div>
    <h1 class="admin-title">Resume / CV</h1>
    <div class="admin-card">
      <p style="font-size:14px;color:#666;margin-bottom:20px;">
        The resume PDF is already bundled in the app at <code>{{ bundledResume }}</code>.
        You can change the download link below to point to a Google Drive, Dropbox, or any other URL — or keep the default bundled file.
      </p>
      <div class="admin-form-group">
        <label for="resume-1" class="admin-label">CV / Resume URL</label>
        <input id="resume-1" v-model="cvUrl" class="admin-input" :placeholder="bundledResume" />
        <p style="font-size:12px;color:#aaa;margin-top:4px;">
          Use <code>{{ bundledResume }}</code> for the bundled file, or paste an HTTP or HTTPS link.
        </p>
      </div>
      <div class="d-flex align-items-center gap-3">
        <button @click="save" :disabled="saving" class="admin-btn admin-btn-primary">
          {{ saving ? 'Saving...' : 'Save' }}
        </button>
        <a :href="resumeUrl(cvUrl)" target="_blank" rel="noopener" class="admin-btn admin-btn-secondary">Preview Current CV</a>
        <span v-if="saveError" role="alert" class="admin-alert-error">{{ saveError }}</span>
        <span v-if="saved" class="admin-alert-success" style="display:inline-block;">Saved!</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { bundledResume, resumeUrl } from '#shared/resume'

definePageMeta({ layout: 'admin' })
useHead({ title: 'Resume – Admin' })

const { data, refresh } = await useFetch('/api/content/personal')
const cvUrl = ref('')
const saving = ref(false)
const saveError = ref('')
const saved = ref(false)

watchEffect(() => {
  cvUrl.value = resumeUrl(data.value?.info?.cvUrl)
})

async function save() {
  saving.value = true
  saved.value = false
  saveError.value = ''
  try {
    await $fetch('/api/content/personal', { method: 'PUT', body: { cvUrl: resumeUrl(cvUrl.value) } })
    saved.value = true
    refresh()
    setTimeout(() => { saved.value = false }, 3000)
  } catch {
    saveError.value = 'The resume link was not saved. Use a path on this site or a full https link.'
  } finally {
    saving.value = false
  }
}
</script>
