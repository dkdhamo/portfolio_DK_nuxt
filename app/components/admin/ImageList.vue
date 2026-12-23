<template>
  <fieldset>
    <legend>Gallery <span class="admin-hint">shown on the case study, in this order</span></legend>
    <ol v-if="list.length">
      <li v-for="(url, i) in list" :key="url + i">
        <img :src="url" :alt="'Gallery image ' + (i + 1)" />
        <span>{{ url }}</span>
        <button type="button" class="admin-btn admin-btn-secondary" :disabled="!i" :aria-label="`Move image ${i + 1} up`" @click="move(i, -1)">↑</button>
        <button type="button" class="admin-btn admin-btn-secondary" :disabled="i === list.length - 1" :aria-label="`Move image ${i + 1} down`" @click="move(i, 1)">↓</button>
        <button type="button" class="admin-btn admin-btn-secondary" :aria-label="`Remove image ${i + 1}`" @click="set(list.filter((_, n) => n !== i))">Remove</button>
      </li>
    </ol>
    <p v-else>No gallery images.</p>
    <AdminImagePicker label="Add image" @pick="path => set([...list, path])" />
    <details><summary>Edit addresses as text</summary>
      <textarea v-model="model" aria-label="Gallery image addresses, one per line" class="admin-input" rows="4" /></details>
  </fieldset>
</template>
<script setup lang="ts">
/** One address per line, the way drafts store it. */
const model = defineModel<string>({ default: '' })
const list = computed(() => model.value.split('\n').map(url => url.trim()).filter(Boolean))
const set = (urls: string[]) => { model.value = urls.join('\n') }
function move(index: number, step: number) {
  const next = [...list.value]
  next.splice(index + step, 0, ...next.splice(index, 1))
  set(next)
}
</script>
<style scoped>
fieldset { border: 0; padding: 0; margin: 14px 0; min-width: 0; }
legend { font-size: .9rem; font-weight: 600; color: #203d37; }
ol { list-style: none; padding: 0; margin: 0 0 10px; }
li { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; padding-block: 8px; border-bottom: 1px solid #dce7e3; }
li img { width: 92px; height: 62px; object-fit: contain; background: #172826; border-radius: 6px; }
li span { flex: 1; min-width: 140px; font-size: .875rem; }
</style>
