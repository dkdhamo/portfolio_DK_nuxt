<template>
  <div class="image-field">
    <img v-if="model && !broken" :src="model" alt="Current image" @error="broken = true" />
    <div v-else class="none">{{ model ? 'This image does not load' : 'No image' }}</div>
    <div>
      <label :for="id">{{ label }} <span v-if="hint" class="admin-hint">{{ hint }}</span></label>
      <input :id="id" v-model.trim="model" class="admin-input" maxlength="500" placeholder="Choose an image, or paste an https address" />
      <AdminImagePicker @pick="(path, caption) => { model = path; emit('caption', caption) }" />
      <button v-if="model" type="button" class="admin-btn admin-btn-secondary" @click="model = ''">Clear</button>
    </div>
  </div>
</template>
<script setup lang="ts">
const model = defineModel<string>({ default: '' })
defineProps<{ label: string; hint?: string }>()
const emit = defineEmits<{ caption: [text: string] }>()
const id = useId()
const broken = ref(false)
watch(model, () => { broken.value = false })
</script>
<style scoped>
.image-field { display: grid; grid-template-columns: 150px minmax(0, 1fr); gap: 16px; align-items: start; margin-block: 10px; }
img, .none { width: 150px; height: 112px; border-radius: 10px; background: #172826; object-fit: contain; }
.none { display: grid; place-items: center; text-align: center; color: #c3d3cd; font-size: .875rem; padding: 8px; }
label { font-weight: 600; font-size: .9rem; color: #203d37; display: block; margin-bottom: 5px; }
.image-field .admin-btn, .image-field :deep(.admin-btn) { margin: 0 6px 6px 0; }
@media (max-width: 560px) { .image-field { grid-template-columns: 1fr; } }
</style>
