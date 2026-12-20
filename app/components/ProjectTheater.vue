<template>
  <div class="viewer">
    <div class="rail">
      <label>Project
        <select v-model="selected" aria-label="Project to explore">
          <option v-for="item in available" :key="item.slug" :value="item.slug">{{ item.title }}</option>
        </select>
      </label>
      <NuxtLink v-if="selected" :to="'/portfolio/' + selected">Read case study ↗</NuxtLink>
    </div>
    <ArchitectureView v-if="flow" :key="selected" :flow="flow" />
    <p v-else-if="status === 'pending'" role="status">Loading projects…</p>
    <p v-else role="status">No walkthrough is available. <NuxtLink to="/portfolio">Browse projects</NuxtLink></p>
  </div>
</template>

<script setup lang="ts">
import { walkthrough } from '#shared/architecture'

const { data, status } = useFetch('/api/projects')
const available = computed(() => (data.value ?? []).filter(project => walkthrough(project.slug, project.presentation)))
const selected = ref('')
watch(available, rows => {
  if (!rows.some(row => row.slug === selected.value)) selected.value = rows[0]?.slug ?? ''
}, { immediate: true })
const flow = computed(() => walkthrough(selected.value, available.value.find(p => p.slug === selected.value)?.presentation))
</script>

<style scoped>
.rail { display:flex; gap:12px; align-items:end; flex-wrap:wrap; justify-content:space-between; }
label { color:#aed7cc; max-width:100%; margin:0; font-size:.9rem; }
select { display:block; color:var(--paper); background:#122120; border:1px solid #74918b; margin-top:4px; padding:9px; border-radius:8px; min-height:44px; max-width:100%; font:inherit; }
select:focus-visible { outline:2px solid var(--brand); outline-offset:3px; }
a { display:inline-flex;align-items:center; min-height:44px; color:var(--brand); }
.viewer { min-height:420px; }
</style>
