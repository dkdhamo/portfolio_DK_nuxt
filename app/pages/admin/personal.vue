<template>
  <div>
    <h1 class="admin-title">Personal Info</h1>
    <form @submit.prevent="save" class="admin-card" v-if="form">
      <AdminDraftShelf scope="personal" :value="form" @restore="(values: Record<string,unknown>) => Object.assign(form,values)" />
      <div class="row">
        <div class="col-md-6">
          <div class="admin-form-group">
            <label for="personal-1" class="admin-label">First Name</label>
            <input id="personal-1" v-model="form.firstName" class="admin-input" required />
          </div>
        </div>
        <div class="col-md-6">
          <div class="admin-form-group">
            <label for="personal-2" class="admin-label">Last Name</label>
            <input id="personal-2" v-model="form.lastName" class="admin-input" required />
          </div>
        </div>
        <div class="col-12">
          <div class="admin-form-group">
            <label for="personal-3" class="admin-label">Title / Role <span class="admin-hint">enter a single homepage role. Older lists use the default heading.</span></label>
            <input id="personal-3" v-model="form.title" aria-label="Homepage role" maxlength="100" class="admin-input" required />
          </div>
        </div>
        <div class="col-12">
          <div class="admin-form-group">
            <label for="personal-4" class="admin-label">Current Role <span class="admin-hint">small line above the bio on /about</span></label>
            <input id="personal-4" v-model="form.currentRole" class="admin-input" placeholder="Software Engineer at TransPerfect, Chennai" />
          </div>
        </div>
        <div class="col-12">
          <div class="admin-form-group">
            <label for="personal-5" class="admin-label">Bio <span class="admin-hint">shown on About</span></label>
            <textarea id="personal-5" v-model="form.bio" class="admin-input" rows="4" required></textarea>
          </div>
        </div>
        <div class="col-12">
          <div class="admin-form-group">
            <label for="personal-6" class="admin-label">Focus <span class="admin-hint">homepage introduction and About, up to 280 characters</span></label>
            <textarea id="personal-6" v-model="form.focus" aria-label="Homepage focus" maxlength="280" class="admin-input" rows="2"></textarea>
          </div>
        </div>
        <div class="col-md-6">
          <div class="admin-form-group">
            <label for="personal-7" class="admin-label">City</label>
            <input id="personal-7" v-model="form.city" class="admin-input" />
          </div>
        </div>
        <div class="col-md-6">
          <div class="admin-form-group">
            <label for="personal-8" class="admin-label">Phone</label>
            <input id="personal-8" v-model="form.phone" class="admin-input" />
          </div>
        </div>
        <div class="col-md-6">
          <div class="admin-form-group">
            <label for="personal-9" class="admin-label">Email (shown on about page)</label>
            <input id="personal-9" v-model="form.email" type="email" class="admin-input" />
          </div>
        </div>
        <div class="col-md-6">
          <div class="admin-form-group">
            <label for="personal-10" class="admin-label">Contact Email (shown on contact page)</label>
            <input id="personal-10" v-model="form.contactEmail" type="email" class="admin-input" />
          </div>
        </div>
        <div class="col-12">
          <div class="admin-form-group">
            <label for="personal-11" class="admin-label">Profile Image URL</label>
            <input id="personal-11" v-model="form.profileImageUrl" class="admin-input" />
          </div>
        </div>
      </div>

      <section aria-labelledby="preview-title" class="intro-preview">
        <h3 id="preview-title" class="admin-label">Homepage preview</h3>
        <strong>{{ preview.role }}</strong>
        <h4>{{ form.firstName }} {{ form.lastName }} (DK)</h4>
        <p>{{ preview.tagline }}</p>
      </section>
      <p role="alert" v-if="saveError">{{ saveError }}</p>
      <h3 class="admin-section-title">Links</h3>
      <div class="row">
        <div class="col-md-6">
          <div class="admin-form-group">
            <label for="personal-12" class="admin-label">LinkedIn URL</label>
            <input id="personal-12" v-model="form.linkedinUrl" class="admin-input" />
          </div>
        </div>
        <div class="col-md-6">
          <div class="admin-form-group">
            <label for="personal-13" class="admin-label">GitHub URL</label>
            <input id="personal-13" v-model="form.githubUrl" class="admin-input" />
          </div>
        </div>
      </div>

      <div class="d-flex align-items-center gap-3 mt-2">
        <button type="submit" :disabled="saving" class="admin-btn admin-btn-primary">
          {{ saving ? 'Saving...' : 'Save Changes' }}
        </button>
        <span v-if="saved" class="admin-alert-success" style="display:inline-block;">Saved!</span>
      </div>
    </form>

    <!-- Impact highlights -->
    <div class="admin-card">
      <h3 class="admin-section-title" style="margin-top:0;">Selected Impact <span class="admin-hint">shown beside your bio on /about</span></h3>

      <div class="row">
        <div class="col-md-4">
          <label for="personal-14" class="admin-label">Value</label>
          <input id="personal-14" v-model="newHighlight.value" class="admin-input" placeholder="40% → 85%" />
        </div>
        <div class="col-md-5">
          <label for="personal-15" class="admin-label">Label</label>
          <input id="personal-15" v-model="newHighlight.label" class="admin-input" placeholder="Test coverage raised on a high-traffic product" />
        </div>
        <div class="col-md-1">
          <label for="personal-16" class="admin-label">Order</label>
          <input id="personal-16" v-model.number="newHighlight.sortOrder" type="number" class="admin-input" />
        </div>
        <div class="col-md-2 d-flex align-items-end">
          <button @click="addHighlight" :disabled="addingHighlight" class="admin-btn admin-btn-primary w-100" style="margin-bottom:12px;">
            {{ addingHighlight ? '...' : 'Add' }}
          </button>
        </div>
      </div>

      <div class="admin-table-wrap">
      <table class="admin-table">
        <thead>
          <tr><th>Value</th><th>Label</th><th>Order</th><th>Actions</th></tr>
        </thead>
        <tbody>
          <tr v-for="h in highlightList" :key="h.id">
            <td data-label="Value">
              <input v-if="editingHighlight === h.id" v-model="highlightForm.value" aria-label="Edit value" class="admin-input" style="margin:0;" />
              <span v-else>{{ h.value }}</span>
            </td>
            <td data-label="Label">
              <input v-if="editingHighlight === h.id" v-model="highlightForm.label" aria-label="Edit label" class="admin-input" style="margin:0;" />
              <span v-else>{{ h.label }}</span>
            </td>
            <td data-label="Order">
              <input v-if="editingHighlight === h.id" v-model.number="highlightForm.sortOrder" aria-label="Edit sortOrder" type="number" class="admin-input" style="margin:0;width:70px;" />
              <span v-else>{{ h.sortOrder }}</span>
            </td>
            <td data-label="Actions">
              <template v-if="editingHighlight === h.id">
                <button @click="saveHighlight(h.id)" class="admin-btn admin-btn-primary" style="margin-right:6px;">Save</button>
                <button @click="editingHighlight = null" class="admin-btn admin-btn-secondary">Cancel</button>
              </template>
              <template v-else>
                <button @click="startEditHighlight(h)" class="admin-btn admin-btn-secondary" style="margin-right:6px;">Edit</button>
                <button @click="deleteHighlight(h.id)" class="admin-btn admin-btn-danger">Delete</button>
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
import { homepageIntro, validIntroPatch } from '#shared/intro'
definePageMeta({ layout: 'admin' })
useHead({ title: 'Personal Info – Admin' })

const { data, refresh } = await useFetch('/api/content/personal')
const saving = ref(false)
const saved = ref(false)

const form = ref<any>(null)
const saveError = ref('')
const preview = computed(() => homepageIntro(form.value))
const highlightList = computed(() => (data.value as any)?.highlights || [])

watchEffect(() => {
  const d = data.value as any
  if (d?.info) form.value = { ...d.info }
})

async function save() {
  saveError.value = ''
  const changes = Object.fromEntries(Object.entries(form.value).filter(
    ([key, value]) => value !== (data.value?.info as Record<string, unknown>)?.[key],
  ))
  if (!validIntroPatch(changes)) {
    saveError.value = 'Enter a role of 1–100 characters and keep the focus text within 280 characters.'
    return
  }
  if (!Object.keys(changes).length) return
  saving.value = true
  saved.value = false
  try {
    await $fetch('/api/content/personal', { method: 'PUT', body: changes })
    saved.value = true
    await refresh()
    setTimeout(() => { saved.value = false }, 3000)
  } catch {
    saveError.value = 'Could not confirm your changes. Check the saved profile and try again.'
  } finally {
    saving.value = false
  }
}

// ── Impact highlights ────────────────────────────────────────
function nextSortOrder() {
  return highlightList.value.reduce((max: number, h: any) => Math.max(max, h.sortOrder ?? 0), 0) + 1
}

const newHighlight = reactive({ value: '', label: '', sortOrder: nextSortOrder() })
const addingHighlight = ref(false)
const editingHighlight = ref<number | null>(null)
const highlightForm = reactive({ value: '', label: '', sortOrder: 0 })

watch(highlightList, () => { newHighlight.sortOrder = nextSortOrder() })

async function addHighlight() {
  if (!newHighlight.value || !newHighlight.label) return
  addingHighlight.value = true
  try {
    await $fetch('/api/content/highlights', { method: 'POST', body: { ...newHighlight } })
    newHighlight.value = ''
    newHighlight.label = ''
    refresh()
  } finally {
    addingHighlight.value = false
  }
}

function startEditHighlight(h: any) {
  editingHighlight.value = h.id
  highlightForm.value = h.value
  highlightForm.label = h.label
  highlightForm.sortOrder = h.sortOrder
}

async function saveHighlight(id: number) {
  await $fetch(`/api/content/highlights/${id}`, { method: 'PUT', body: { ...highlightForm } })
  editingHighlight.value = null
  refresh()
}

async function deleteHighlight(id: number) {
  if (!confirm('Delete this highlight?')) return
  await $fetch(`/api/content/highlights/${id}`, { method: 'DELETE' })
  refresh()
}
</script>

<style scoped>
.intro-preview { background: #111; color: #fbf9f5; border-radius: 12px; padding: 24px; overflow-wrap: anywhere; }
.intro-preview strong { color: #ff812d; }
.intro-preview h4 { font-weight: 800; margin: 8px 0; }
</style>
