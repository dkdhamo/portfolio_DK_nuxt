<template>
  <div>
    <details class="admin-card" :open="!rows.length">
      <summary>Add {{ noun }}</summary>
      <form novalidate @submit.prevent="add">
        <AdminEntryFields :fields="fields" :value="fresh" :rows="rows" />
        <button class="admin-btn admin-btn-primary" :disabled="studio.busy.value">Add {{ noun }}</button>
      </form>
    </details>
    <AdminNotice :studio="studio" />
    <p v-if="error" class="admin-alert-error" role="alert">This list could not be loaded. Reload the page and check that you are signed in.</p>

    <section v-for="(group, g) in groups" :key="group.name" class="admin-card">
      <div v-if="groupOf" class="group">
        <h2>{{ group.name }}</h2>
        <template v-if="movableGroups">
          <button type="button" class="step" :disabled="!g || studio.busy.value" :aria-label="'Move group ' + group.name + ' up'" @click="moveGroup(g, -1)">↑</button>
          <button type="button" class="step" :disabled="g === groups.length - 1 || studio.busy.value" :aria-label="'Move group ' + group.name + ' down'" @click="moveGroup(g, 1)">↓</button>
        </template>
      </div>
      <ul>
        <li v-for="(row, i) in group.items" :key="row.id" :class="{ off: row.hidden, target: over === row.id }"
          @dragover="hover($event, group.name, row.id)" @dragleave="over = 0" @drop.prevent="drop(group.items, i)">
          <form v-if="editing === row.id" novalidate @submit.prevent="save(row)">
            <AdminDraftShelf :scope="draftScope + '-' + row.id" :value="form" @restore="value => Object.assign(form, pick(value))" />
            <AdminEntryFields :fields="fields" :value="form" :rows="rows" />
            <button class="admin-btn admin-btn-primary" :disabled="studio.busy.value">Save</button>
            <button type="button" class="admin-btn admin-btn-secondary" @click="editing = 0">Cancel</button>
          </form>
          <div v-else class="row-line">
            <span class="grip" draggable="true" title="Drag to reorder" aria-hidden="true" @dragstart="lift($event, row.id, group.name)" @dragend="held = undefined; over = 0">⠿</span>
            <div class="text"><strong>{{ row[titleKey] }}</strong><span v-if="detail">{{ detail(row) }}</span><em v-if="row.hidden">Hidden from the site</em></div>
            <div class="acts">
              <button type="button" class="step" :disabled="!i || studio.busy.value" :aria-label="'Move ' + row[titleKey] + ' up'" @click="move(group.items, i, i - 1)">↑</button>
              <button type="button" class="step" :disabled="i === group.items.length - 1 || studio.busy.value" :aria-label="'Move ' + row[titleKey] + ' down'" @click="move(group.items, i, i + 1)">↓</button>
              <button type="button" class="admin-btn admin-btn-secondary" :disabled="studio.busy.value" :aria-label="(row.hidden ? 'Show ' : 'Hide ') + row[titleKey]" @click="toggle(row)">{{ row.hidden ? 'Show' : 'Hide' }}</button>
              <button type="button" class="admin-btn admin-btn-secondary" :aria-label="'Edit ' + row[titleKey]" @click="edit(row)">Edit</button>
              <button type="button" class="admin-btn admin-btn-danger" :disabled="studio.busy.value" :aria-label="'Delete ' + row[titleKey]" @click="remove(row)">Delete</button>
            </div>
          </div>
        </li>
      </ul>
    </section>
  </div>
</template>

<script setup lang="ts">
import { entryProblems, type EntryKind } from '#shared/publishing'

export type Field = { key: string; label: string; hint?: string; type?: 'text' | 'long' | 'choice'; options?: Record<string, string>; suggest?: boolean; max: number; value?: string }
type Row = Record<string, any> & { id: number; hidden: boolean }
const props = defineProps<{
  kind: EntryKind; noun: string; fields: Field[]; titleKey: string
  detail?: (row: Row) => string
  /** Splits the list the way the site shows it. Items move within their group. */
  groupOf?: (row: Row) => string
  movableGroups?: boolean
}>()
const studio = useStudio()
const { data, refresh, error } = await useFetch<Row[]>(() => '/api/admin/entries/' + props.kind)
const rows = computed(() => data.value ?? [])
const base = '/api/admin/entries/' + props.kind
const draftScope = { skills: 'skill', experience: 'experience', highlights: 'highlight' }[props.kind]
const groups = computed(() => {
  const list: { name: string; items: Row[] }[] = []
  for (const row of rows.value) {
    const name = props.groupOf?.(row) ?? ''
    const group = list.find(item => item.name === name)
    if (group) group.items.push(row)
    else list.push({ name, items: [row] })
  }
  return list
})

const blank = () => Object.fromEntries(props.fields.map(field => [field.key, field.value ?? '']))
const pick = (row: Record<string, unknown>) => Object.fromEntries(props.fields.map(({ key }) => [key, String(row[key] ?? '')]))
const fresh = reactive<Record<string, string>>(blank())
const form = reactive<Record<string, string>>(blank())
const editing = ref(0)

async function change(action: () => Promise<unknown>, done: string) {
  const ok = await studio.run(action, done)
  await refresh()
  return ok
}
function check(value: Record<string, string>) {
  const problems = entryProblems(props.kind, value)
  studio.report(problems)
  return !problems.length
}
async function add() {
  if (check(fresh) && await change(() => $fetch(base, { method: 'POST', body: fresh }), `Added “${fresh[props.titleKey]}”.`)) Object.assign(fresh, { ...blank(), ...keep() })
}
/** Adding several entries to one group is common, so the group choice stays. */
const keep = () => Object.fromEntries(props.fields.filter(field => field.suggest || field.type === 'choice').map(({ key }) => [key, fresh[key]]))
function edit(row: Row) { Object.assign(form, pick(row)); editing.value = row.id; studio.report([]) }
async function save(row: Row) {
  if (check(form) && await change(() => $fetch(`${base}/${row.id}`, { method: 'PUT', body: form }), `Saved “${form[props.titleKey]}”.`)) editing.value = 0
}
const toggle = (row: Row) => change(() => $fetch(`${base}/${row.id}/visibility`, { method: 'PUT', body: { hidden: !row.hidden } }),
  row.hidden ? `“${row[props.titleKey]}” is on the site again.` : `“${row[props.titleKey]}” is hidden from the site.`)
async function remove(row: Row) {
  if (confirm(`Delete “${row[props.titleKey]}” for good?\n\nTo take it off the site and keep it here, choose Hide instead.`))
    await change(() => $fetch(`${base}/${row.id}`, { method: 'DELETE' }), `Deleted “${row[props.titleKey]}”.`)
}
const saveOrder = (list: Row[]) => {
  data.value = list
  return change(() => $fetch(base + '/order', { method: 'PUT', body: { ids: list.map(row => row.id) } }), 'New order saved.')
}
function move(items: Row[], from: number, to: number) {
  if (from === to || studio.busy.value) return
  const next = [...items]
  next.splice(to, 0, ...next.splice(from, 1))
  saveOrder(groups.value.flatMap(group => group.items === items ? next : group.items))
}
function moveGroup(index: number, step: number) {
  const next = [...groups.value]
  next.splice(index + step, 0, ...next.splice(index, 1))
  saveOrder(next.flatMap(group => group.items))
}

const held = ref<{ id: number; group: string }>()
const over = ref(0)
function lift(event: DragEvent, id: number, group: string) {
  held.value = { id, group }
  // Firefox only starts a drag that carries data.
  event.dataTransfer?.setData('text/plain', '')
}
function hover(event: DragEvent, group: string, id: number) {
  if (held.value?.group !== group) return
  event.preventDefault()
  over.value = id
}
function drop(items: Row[], to: number) {
  const from = items.findIndex(row => row.id === held.value?.id)
  if (from >= 0) move(items, from, to)
}
</script>

<style scoped>
ul { list-style: none; margin: 0; padding: 0; }
li + li { border-top: 1px solid #dce7e3; }
h2 { font-size: 1.1rem; font-weight: 650; margin: 0 auto 0 0; }
summary { font-weight: 650; cursor: pointer; }
.group { display: flex; align-items: center; gap: 6px; margin-bottom: 8px; }
.row-line { display: flex; align-items: center; gap: 12px; padding-block: 9px; }
.text { flex: 1; min-width: 0; display: grid; gap: 1px; }
.text strong { font-weight: 600; }
.text span { color: #4d625c; font-size: .9rem; }
.text em { color: #82511b; font-size: .875rem; font-style: normal; font-weight: 600; }
.off strong { color: #5b6d68; }
.grip { cursor: grab; color: #6d817b; font-size: 1.25rem; padding: 8px 4px; }
.target { box-shadow: inset 0 3px #137e70; }
.acts { display: flex; gap: 6px; }
.step { border: 1px solid #a4bcb6; border-radius: 9px; background: #fff; color: #16433c; font-size: 1.05rem; }
.step:disabled { opacity: .4; }
@media (max-width: 760px) { .row-line { flex-wrap: wrap; } .grip { display: none; } .text { flex-basis: 100%; } .acts { flex-wrap: wrap; } }
</style>
