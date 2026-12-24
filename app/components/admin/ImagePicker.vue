<template>
  <button type="button" class="admin-btn admin-btn-secondary" @click="show">{{ label }}</button>
  <Teleport to="body">
    <dialog ref="box" class="admin-main picker" aria-label="Choose an image" @click.self="box?.close()">
      <div class="top"><h2>Choose an image</h2><button type="button" class="admin-btn admin-btn-secondary" @click="box?.close()">Close</button></div>
      <p v-if="failed" role="alert">The library could not be loaded. Close this and try again.</p>
      <ul v-if="images.length">
        <li v-for="image in images" :key="image.id"><button type="button" @click="pick(`/api/media/${image.id}.webp`, image.caption)">
          <img :src="`/api/media/${image.id}.webp`" alt="" loading="lazy" />{{ image.caption }}</button></li>
      </ul>
      <p v-else-if="!failed">Your library is empty. Upload the first image below.</p>
      <h3>Upload a new one</h3>
      <AdminImageUpload v-if="open" @uploaded="pick" />
    </dialog>
  </Teleport>
</template>
<script setup lang="ts">
withDefaults(defineProps<{ label?: string }>(), { label: 'Choose from library' })
const emit = defineEmits<{ pick: [path: string, caption: string] }>()
const box = ref<HTMLDialogElement>()
const images = ref<{ id: number; caption: string }[]>([])
const failed = ref(false)
const open = ref(false)
async function show() {
  open.value = true
  box.value?.showModal()
  try { images.value = await $fetch('/api/admin/media'); failed.value = false } catch { failed.value = true }
}
function pick(path: string, caption: string) { emit('pick', path, caption); box.value?.close() }
</script>
<style scoped>
.picker { margin: auto; width: min(880px, calc(100% - 24px)); max-height: calc(100dvh - 32px); overflow: auto; border: 0; border-radius: 16px; padding: 22px; color: #172827; background: #fff; font-family: system-ui, sans-serif; }
.picker::backdrop { background: #0a1715b8; }
.top { display: flex; justify-content: space-between; align-items: center; }
h2 { font-size: 1.3rem; margin: 0; } h3 { font-size: 1.05rem; margin: 20px 0 8px; }
ul { list-style: none; padding: 0; margin: 16px 0 0; display: grid; gap: 10px; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); }
li button { width: 100%; border: 1px solid #cbdad5; border-radius: 10px; background: #f6faf8; padding: 8px; font-size: .875rem; text-align: left; }
li button:hover { border-color: #137e70; }
li img { display: block; width: 100%; height: 100px; object-fit: contain; background: #172826; border-radius: 6px; margin-bottom: 6px; }
</style>
