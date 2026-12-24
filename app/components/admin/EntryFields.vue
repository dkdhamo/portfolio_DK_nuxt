<template>
  <div class="fields">
    <label v-for="field in fields" :key="field.key" :class="field.type">{{ field.label }}
      <span v-if="field.hint" class="admin-hint">{{ field.hint }}</span>
      <textarea v-if="field.type === 'long'" v-model="value[field.key]" class="admin-input" rows="4" :maxlength="field.max" />
      <select v-else-if="field.type === 'choice'" v-model="value[field.key]" class="admin-input"><option v-for="(name, key) in field.options" :key="key" :value="key">{{ name }}</option></select>
      <input v-else v-model="value[field.key]" class="admin-input" :maxlength="field.max" :list="field.suggest ? id + field.key : undefined" />
      <datalist v-if="field.suggest" :id="id + field.key"><option v-for="name in known(field.key)" :key="name" :value="name" /></datalist>
    </label>
  </div>
</template>
<script setup lang="ts">
import type { Field } from './EntryList.vue'
const props = defineProps<{ fields: Field[]; value: Record<string, string>; rows: Record<string, any>[] }>()
const id = useId()
const known = (key: string) => [...new Set(props.rows.map(row => row[key]).filter(Boolean))]
</script>
<style scoped>
.fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 230px), 1fr)); gap: 4px 16px; margin-top: 8px; }
label { font-weight: 600; font-size: .9rem; color: #203d37; }
.long { grid-column: 1 / -1; }
.admin-input { display: block; margin-top: 5px; }
</style>
