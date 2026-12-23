<template>
  <section>
    <h1 class="admin-title">Media library</h1>
    <div class="admin-card">
      <h2>Upload an image</h2>
      <p>Images here are public. Large ones are resized and all are saved as WebP.</p>
      <AdminImageUpload @uploaded="refresh()" />
    </div>
    <AdminNotice :studio="studio" />
    <p v-if="error" role="alert" class="admin-alert-error">The library could not be loaded. Reload the page and check that you are signed in.</p>
    <p v-else-if="!data?.length">No images yet.</p>
    <div class="library">
      <article v-for="asset in data" :key="asset.id" class="admin-card">
        <img loading="lazy" :src="path(asset.id)" :alt="asset.caption" />
        <form v-if="editing === asset.id" @submit.prevent="rename(asset.id)">
          <label>Description<input v-model="caption" class="admin-input" maxlength="160" /></label>
          <button class="admin-btn admin-btn-primary" :disabled="studio.busy.value">Save</button>
          <button type="button" class="admin-btn admin-btn-secondary" @click="editing = 0">Cancel</button>
        </form>
        <template v-else>
          <h2>{{ asset.caption }}</h2>
          <small>{{ asset.width }} × {{ asset.height }}</small>
          <small>{{ asset.used.length ? 'Used in ' + asset.used.join(', ') : 'Not used yet' }}</small>
          <button class="admin-btn admin-btn-secondary" :aria-label="'Edit description of ' + asset.caption" @click="editing = asset.id; caption = asset.caption">Edit description</button>
          <button class="admin-btn admin-btn-danger" :disabled="!!asset.used.length || studio.busy.value" :aria-label="'Delete ' + asset.caption" @click="remove(asset.id, asset.caption)">Delete</button>
        </template>
      </article>
    </div>
  </section>
</template>
<script setup lang="ts">
definePageMeta({ layout: 'admin' })
useHead({ title: 'Media library · DK Studio' })
const { data, refresh, error } = await useFetch('/api/admin/media')
const studio = useStudio()
const editing = ref(0)
const caption = ref('')
const path = (id: number) => `/api/media/${id}.webp`
async function rename(id: number) {
  if (!caption.value.trim()) return studio.report(['Describe the image.'])
  if (await studio.run(() => $fetch(`/api/admin/media/${id}`, { method: 'PUT', body: { caption: caption.value } }), 'Description saved.')) editing.value = 0
  await refresh()
}
async function remove(id: number, name: string) {
  if (!confirm(`Delete “${name}” for good?`)) return
  await studio.run(() => $fetch(`/api/admin/media/${id}`, { method: 'DELETE' }), `Deleted “${name}”.`)
  await refresh()
}
</script>
<style scoped>
.library { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 240px), 1fr)); gap: 16px; }
.library .admin-card { margin: 0; }
article img { width: 100%; height: 180px; background: #172826; border-radius: 8px; object-fit: contain; }
h2 { font-size: 1.05rem; font-weight: 650; margin: 12px 0 4px; }
.admin-card > h2 { margin-top: 0; }
article.admin-card > h2 { margin-top: 12px; }
small { display: block; margin-bottom: 8px; font-size: .875rem; color: #4d625c; }
article .admin-btn { margin: 0 6px 6px 0; }
label { display: block; font-weight: 600; margin-top: 10px; }
</style>
