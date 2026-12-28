<template>
  <form class="upload" @submit.prevent="upload">
    <label>Choose an image <span class="admin-hint">JPEG, PNG or WebP. Large photos are made smaller for you.</span>
      <input ref="picker" class="admin-input" type="file" accept="image/png,image/jpeg,image/webp" @change="choose" /></label>
    <img v-if="sample" :src="sample" alt="The image you chose" />
    <label>Describe it <span class="admin-hint">read aloud to people who cannot see it</span>
      <input v-model="caption" class="admin-input" maxlength="160" /></label>
    <button class="admin-btn admin-btn-primary" :disabled="studio.busy.value">{{ studio.busy.value ? 'Uploading…' : 'Upload' }}</button>
    <AdminNotice :studio="studio" />
  </form>
</template>
<script setup lang="ts">
const emit = defineEmits<{ uploaded: [path: string, caption: string] }>()
const studio = useStudio()
const picker = ref<HTMLInputElement>()
const caption = ref('')
const sample = ref('')
let file: File | undefined
function choose() {
  file = picker.value?.files?.[0]
  URL.revokeObjectURL(sample.value)
  sample.value = file ? URL.createObjectURL(file) : ''
  studio.report([])
}
async function upload() {
  const problems = [!file && 'Choose an image first.', !caption.value.trim() && 'Describe the image.'].filter(Boolean) as string[]
  if (problems.length) return studio.report(problems)
  let id = 0
  const text = caption.value.trim()
  if (!await studio.run(async () => {
    const small = await shrinkPicture(file!).catch(() => { throw new StudioError('This file does not open as a picture. Choose a JPEG, PNG or WebP.') })
    id = (await $fetch<{ id: number }>('/api/admin/media', { method: 'POST', body: { caption: text, data: await readFile(small) } })).id
  }, 'Uploaded.')) return
  picker.value!.value = caption.value = ''
  file = undefined
  URL.revokeObjectURL(sample.value)
  sample.value = ''
  emit('uploaded', `/api/media/${id}.webp`, text)
}
onBeforeUnmount(() => URL.revokeObjectURL(sample.value))
</script>
<style scoped>
.upload { display: grid; gap: 6px; justify-items: start; }
label { font-weight: 600; width: 100%; }
.admin-input { display: block; margin-top: 5px; }
img { max-height: 150px; max-width: 100%; border-radius: 8px; }
</style>
