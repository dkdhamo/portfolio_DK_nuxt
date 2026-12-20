<template>
  <div>
    <h1 class="admin-title">Skills</h1>

    <!-- Add Skill -->
    <div class="admin-card">
      <h3 style="font-size:16px;font-weight:700;margin-bottom:16px;">Add New Skill</h3>
      <div class="row">
        <div class="col-md-5">
          <label for="skills-1" class="admin-label">Skill Name</label>
          <input id="skills-1" v-model="newSkill.name" class="admin-input" placeholder="e.g. React.js / TypeScript" />
        </div>
        <div class="col-md-3">
          <label for="skills-2" class="admin-label">Category</label>
          <input id="skills-2" v-model="newSkill.category" class="admin-input" list="skill-categories" placeholder="e.g. Backend" />
          <datalist id="skill-categories">
            <option v-for="c in existingCategories" :key="c" :value="c" />
          </datalist>
        </div>
        <div class="col-md-2">
          <label for="skills-3" class="admin-label">Order</label>
          <input id="skills-3" v-model.number="newSkill.sortOrder" type="number" class="admin-input" />
        </div>
        <div class="col-md-2 d-flex align-items-end">
          <button @click="addSkill" :disabled="adding" class="admin-btn admin-btn-primary w-100" style="margin-bottom:12px;">
            {{ adding ? '...' : 'Add' }}
          </button>
        </div>
      </div>
    </div>

    <label class="admin-search">Find skills
      <input type="search" class="admin-input" v-model.trim="search" placeholder="Skill or category" />
    </label>
    <p role="status" v-if="search">{{ results.length }} matches</p>
    <div class="admin-card">
      <div class="admin-table-wrap">
      <table class="admin-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Category</th>
            <th>Order</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="skill in results" :key="skill.id">
            <td data-label="Name">
              <input v-if="editing === skill.id" v-model="editForm.name" aria-label="Edit name" class="admin-input" style="margin:0;" />
              <span v-else>{{ skill.name }}</span>
            </td>
            <td data-label="Category">
              <input v-if="editing === skill.id" v-model="editForm.category" aria-label="Edit category" class="admin-input" list="skill-categories" style="margin:0;width:150px;" />
              <span v-else>{{ skill.category }}</span>
            </td>
            <td data-label="Order">
              <input v-if="editing === skill.id" v-model.number="editForm.sortOrder" aria-label="Edit sortOrder" type="number" class="admin-input" style="margin:0;width:70px;" />
              <span v-else>{{ skill.sortOrder }}</span>
            </td>
            <td data-label="Actions">
              <template v-if="editing === skill.id">
                <AdminDraftShelf :scope="'skill-' + skill.id" :value="editForm" @restore="(v: Record<string,unknown>) => Object.assign(editForm, v)" />
                <button @click="saveEdit(skill.id)" class="admin-btn admin-btn-primary" style="margin-right:6px;">Save</button>
                <button @click="editing = null" class="admin-btn admin-btn-secondary">Cancel</button>
              </template>
              <template v-else>
                <button @click="startEdit(skill)" class="admin-btn admin-btn-secondary" style="margin-right:6px;">Edit</button>
                <button @click="deleteSkill(skill.id)" class="admin-btn admin-btn-danger">Delete</button>
              </template>
            </td>
          </tr>
        </tbody>
      </table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'admin' })
useHead({ title: 'Skills – Admin' })

const { data, refresh } = await useFetch('/api/content/skills')
const search = ref('')
const skillsList = computed(() => (data.value as any[]) || [])
const results = computed(() => skillsList.value.filter(item => item.id === editing.value ||
  [item.name,item.category].join(' ').toLowerCase().includes(search.value.toLowerCase())))

const existingCategories = computed(() =>
  Array.from(new Set(skillsList.value.map((s: any) => s.category).filter(Boolean)))
)

function nextSortOrder() {
  return skillsList.value.reduce((max, s) => Math.max(max, s.sortOrder ?? 0), 0) + 1
}

const newSkill = reactive({ name: '', category: 'Backend', sortOrder: nextSortOrder() })
const adding = ref(false)
const editing = ref<number | null>(null)
const editForm = reactive({ name: '', category: '', sortOrder: 0 })

watch(skillsList, () => { newSkill.sortOrder = nextSortOrder() })

async function addSkill() {
  if (!newSkill.name) return
  adding.value = true
  try {
    await $fetch('/api/content/skills', { method: 'POST', body: { ...newSkill } })
    newSkill.name = ''
    refresh()
  } finally {
    adding.value = false
  }
}

function startEdit(skill: any) {
  editing.value = skill.id
  editForm.name = skill.name
  editForm.category = skill.category
  editForm.sortOrder = skill.sortOrder
}

async function saveEdit(id: number) {
  await $fetch(`/api/content/skills/${id}`, { method: 'PUT', body: { ...editForm } })
  editing.value = null
  refresh()
}

async function deleteSkill(id: number) {
  if (!confirm('Delete this skill?')) return
  await $fetch(`/api/content/skills/${id}`, { method: 'DELETE' })
  refresh()
}
</script>
