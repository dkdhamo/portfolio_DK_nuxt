<template>
  <div class="shelf">
    <button type="button" class="admin-btn admin-btn-secondary" :disabled="busy" @click="save">Save private draft</button>
    <button type="button" class="admin-btn admin-btn-secondary" :aria-expanded="open" @click="toggle">Saved copies</button>
    <span role="status">{{ status }}</span>
    <div v-if="open" class="copies">
      <p v-if="!copies.length">No saved copies for this item.</p>
      <div v-for="copy in copies" :key="copy.id">
        <span>#{{ copy.id }} · {{ copy.author }} · {{ atHome(copy.saved) }}</span>
        <button type="button" class="admin-btn admin-btn-secondary" @click="restore(copy.content)">Load copy</button>
      </div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { atHome } from '#shared/time'
const props = defineProps<{ scope: string; value: object }>()
const emit = defineEmits<{ restore: [content: Record<string,unknown>] }>()
const status = ref('')
const open = ref(false)
const busy = ref(false)
const copies = ref<{id:number; author:string; saved:number; content:Record<string,unknown>}[]>([])
watch(() => props.scope, () => { copies.value=[]; open.value=false; status.value='' })
async function list() {
  const scope = props.scope
  const rows = await $fetch('/api/admin/drafts',{query:{scope}})
  if (scope === props.scope) copies.value=rows
}
async function toggle() {
  open.value = !open.value
  if (open.value) try { await list() } catch { status.value = 'Unable to load saved drafts.' }
}
function restore(value: Record<string,unknown>) {
  if (!confirm('Replace the fields in this editor with the saved copy?')) return
  emit('restore',JSON.parse(JSON.stringify(value)))
  status.value='Loaded into editor. Review before publishing.'
}
async function save() {
  busy.value=true
  try {
    await $fetch('/api/admin/drafts',{method:'POST',body:{scope:props.scope,content:props.value}})
    status.value='Private draft saved.'
    if (open.value) await list()
  } catch { status.value='Draft could not be saved.' }
  finally { busy.value=false }
}
</script>
<style scoped>
.shelf { display:flex; align-items:center; gap:9px; flex-wrap:wrap; margin-block:12px; font-size:.88rem; color:#24564c; }
.copies { width:100%; white-space:normal; }
.copies > div { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; padding:8px; border-top:1px solid #cbdad5; }
</style>
