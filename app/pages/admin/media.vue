<template>
  <section>
    <h1 class="admin-title">Media library</h1>
    <form class="admin-card" @submit.prevent="upload">
      <p>Upload public portfolio images only. JPEG, PNG or WebP up to 2 MB. Files are resized and converted to WebP. Copy the path into a portrait, project or sharing field.</p>
      <label>Image description<input class="admin-input" v-model.trim="caption" required maxlength="160" /></label>
      <label>Choose image<input ref="picker" class="admin-input" required type="file" accept="image/png,image/jpeg,image/webp" /></label>
      <button class="admin-btn admin-btn-primary" :disabled="busy">{{ busy ? 'Uploading…' : 'Upload public image' }}</button>
      <p role="status">{{ status }}</p>
    </form>
    <p v-if="error" role="alert">Cannot load the media library.</p>
    <div class="library">
      <article v-for="asset in data" :key="asset.id" class="admin-card">
        <img loading="lazy" :src="path(asset.id)" :alt="asset.caption" />
        <h2>{{ asset.caption }}</h2>
        <small>{{ asset.width }} × {{ asset.height }} · WebP</small>
        <input class="admin-input" readonly :aria-label="'Path for ' + asset.caption" :value="path(asset.id)" @focus="($event.target as HTMLInputElement).select()" />
        <button class="admin-btn admin-btn-secondary" @click="copy(asset.id)">{{ copied === asset.id ? 'Copied' : 'Copy path' }}</button>
      </article>
    </div>
  </section>
</template>
<script setup lang="ts">
definePageMeta({layout:'admin'})
useHead({title:'Media library · DK Studio'})
const {data,refresh,error} = await useFetch('/api/admin/media')
const caption = ref('')
const picker = ref<HTMLInputElement>()
const busy = ref(false)
const status = ref('')
const copied = ref(0)
const path = (id: number) => '/api/media/' + id + '.webp'
async function copy(id: number) {
  try { await navigator.clipboard.writeText(path(id)); copied.value = id }
  catch { status.value = 'Select the image path and copy it manually.' }
}
async function upload() {
  const file = picker.value?.files?.[0]
  if (!file || file.size > 2097152) { status.value = 'Select an image up to 2 MB.'; return }
  busy.value = true
  try {
    const data = await new Promise<string>((resolve,reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '')
      reader.onerror = reject
      reader.readAsDataURL(file)
    })
    await $fetch('/api/admin/media',{method:'POST',body:{caption:caption.value,data}})
    caption.value = ''
    picker.value!.value = ''
    await refresh()
    status.value = 'Image available in the library.'
  } catch { status.value = 'Upload failed. Check the format, dimensions and your session.' }
  finally { busy.value = false }
}
</script>
<style scoped>
.library { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr)); gap:16px; }
label { display:block; font-weight:600; }
img { width:100%; height:180px; background:#172826; border-radius:8px; object-fit:contain; }
h2 { font-size:1.05rem; margin:15px 0 5px; }
small { display:block; margin-bottom:10px; }
</style>
