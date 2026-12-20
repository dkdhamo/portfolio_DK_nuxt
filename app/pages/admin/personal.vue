<template>
  <div>
    <h1 class="admin-title">Personal Info</h1>
    <form @submit.prevent="save" class="admin-card" v-if="form">
      <AdminDraftShelf scope="personal" :value="form" @restore="(values: Record<string,unknown>) => Object.assign(form,values)" />
      <div class="row">
        <div class="col-md-6">
          <div class="admin-form-group">
            <label class="admin-label">First Name</label>
            <input v-model="form.firstName" class="admin-input" required />
          </div>
        </div>
        <div class="col-md-6">
          <div class="admin-form-group">
            <label class="admin-label">Last Name</label>
            <input v-model="form.lastName" class="admin-input" required />
          </div>
        </div>
        <div class="col-12">
          <div class="admin-form-group">
            <label class="admin-label">Title / Role <span class="admin-hint">enter a single homepage role. Older lists use the default heading.</span></label>
            <input v-model="form.title" aria-label="Homepage role" maxlength="100" class="admin-input" required />
          </div>
        </div>
        <div class="col-12">
          <div class="admin-form-group">
            <label class="admin-label">Current Role <span class="admin-hint">small line above the bio on /about</span></label>
            <input v-model="form.currentRole" class="admin-input" placeholder="Software Engineer at TransPerfect, Chennai" />
          </div>
        </div>
        <div class="col-12">
          <div class="admin-form-group">
            <label class="admin-label">Bio <span class="admin-hint">shown on About</span></label>
            <textarea v-model="form.bio" class="admin-input" rows="4" required></textarea>
          </div>
        </div>
        <div class="col-12">
          <div class="admin-form-group">
            <label class="admin-label">Focus <span class="admin-hint">homepage introduction and About, up to 180 characters</span></label>
            <textarea v-model="form.focus" aria-label="Homepage focus" maxlength="180" class="admin-input" rows="2"></textarea>
          </div>
        </div>
        <div class="col-md-6">
          <div class="admin-form-group">
            <label class="admin-label">City</label>
            <input v-model="form.city" class="admin-input" />
          </div>
        </div>
        <div class="col-md-6">
          <div class="admin-form-group">
            <label class="admin-label">Phone</label>
            <input v-model="form.phone" class="admin-input" />
          </div>
        </div>
        <div class="col-md-6">
          <div class="admin-form-group">
            <label class="admin-label">Email (shown on about page)</label>
            <input v-model="form.email" type="email" class="admin-input" />
          </div>
        </div>
        <div class="col-md-6">
          <div class="admin-form-group">
            <label class="admin-label">Contact Email (shown on contact page)</label>
            <input v-model="form.contactEmail" type="email" class="admin-input" />
          </div>
        </div>
        <div class="col-12">
          <div class="admin-form-group">
            <label class="admin-label">Profile Image URL</label>
            <input v-model="form.profileImageUrl" class="admin-input" />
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
            <label class="admin-label">LinkedIn URL</label>
            <input v-model="form.linkedinUrl" class="admin-input" />
          </div>
        </div>
        <div class="col-md-6">
          <div class="admin-form-group">
            <label class="admin-label">GitHub URL</label>
            <input v-model="form.githubUrl" class="admin-input" />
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
          <label class="admin-label">Value</label>
          <input v-model="newHighlight.value" class="admin-input" placeholder="40% → 85%" />
        </div>
        <div class="col-md-5">
          <label class="admin-label">Label</label>
          <input v-model="newHighlight.label" class="admin-input" placeholder="Test coverage raised on a high-traffic product" />
        </div>
        <div class="col-md-1">
          <label class="admin-label">Order</label>
          <input v-model.number="newHighlight.sortOrder" type="number" class="admin-input" />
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
            <td>
              <input v-if="editingHighlight === h.id" v-model="highlightForm.value" class="admin-input" style="margin:0;" />
              <span v-else>{{ h.value }}</span>
            </td>
            <td>
              <input v-if="editingHighlight === h.id" v-model="highlightForm.label" class="admin-input" style="margin:0;" />
              <span v-else>{{ h.label }}</span>
            </td>
            <td>
              <input v-if="editingHighlight === h.id" v-model.number="highlightForm.sortOrder" type="number" class="admin-input" style="margin:0;width:70px;" />
              <span v-else>{{ h.sortOrder }}</span>
            </td>
            <td>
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
    saveError.value = 'Enter a role of 1–100 characters and keep the focus text under 181 characters.'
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
