<template>
  <div class="row">
    <div class="col-md-6">
      <div class="admin-form-group">
        <label class="admin-label" :for="prefix + '-1'">Title</label>
        <input :id="prefix + '-1'" :value="modelValue.title" maxlength="150" @input="set('title', ($event.target as HTMLInputElement).value)" class="admin-input" placeholder="Project title" />
      </div>
    </div>
    <div class="col-md-6">
      <div class="admin-form-group">
        <label class="admin-label" :for="prefix + '-2'">Type</label>
        <select :id="prefix + '-2'" :value="modelValue.projectType" @change="set('projectType', ($event.target as HTMLSelectElement).value)" class="admin-input">
          <option :selected="modelValue.projectType === 'Developer Tooling'">Developer Tooling</option>
          <option :selected="modelValue.projectType === 'AI / ML'">AI / ML</option>
          <option :selected="modelValue.projectType === 'Platform'">Platform</option>
          <option :selected="modelValue.projectType === 'Web App'">Web App</option>
          <option :selected="modelValue.projectType === 'Website'">Website</option>
          <option :selected="modelValue.projectType === 'E-commerce'">E-commerce</option>
          <option :selected="modelValue.projectType === 'Other'">Other</option>
        </select>
      </div>
    </div>

    <div class="col-md-6">
      <div class="admin-form-group">
        <label class="admin-label" :for="prefix + '-4'">Web address name <span class="admin-hint">/portfolio/this-part. Leave empty to use the title. Old links lead to a new name</span></label>
        <input :id="prefix + '-4'" :value="modelValue.slug" maxlength="90" @input="set('slug', ($event.target as HTMLInputElement).value)" class="admin-input" placeholder="azure-devops-mcp-server" />
      </div>
    </div>
    <div class="col-md-4">
      <div class="admin-form-group">
        <label class="admin-label" :for="prefix + '-5'">Employer or client <span class="admin-hint">shown only when it starts with an employer from Experience, such as "Company, internal tool"</span></label>
        <input :id="prefix + '-5'" :value="modelValue.client" maxlength="5000" @input="set('client', ($event.target as HTMLInputElement).value)" class="admin-input" placeholder="Company, internal tooling" />
      </div>
    </div>
    <div class="col-md-2">
      <div class="admin-form-group">
        <label class="admin-label" :for="prefix + '-6'">Year</label>
        <input :id="prefix + '-6'" :value="modelValue.year" maxlength="5000" @input="set('year', ($event.target as HTMLInputElement).value)" class="admin-input" placeholder="2025" />
      </div>
    </div>

    <div class="col-12">
      <div class="admin-form-group">
        <label class="admin-label" :for="prefix + '-7'">Stack</label>
        <input :id="prefix + '-7'" :value="modelValue.tools" maxlength="5000" @input="set('tools', ($event.target as HTMLInputElement).value)" class="admin-input" placeholder="TypeScript, Node.js, Azure DevOps REST API" />
      </div>
    </div>

    <div class="col-12">
      <div class="admin-form-group">
        <label class="admin-label" :for="prefix + '-8'">Summary <span class="admin-hint">one line, shown on the work index card</span></label>
        <input :id="prefix + '-8'" :value="modelValue.summary" maxlength="5000" @input="set('summary', ($event.target as HTMLInputElement).value)" class="admin-input" />
      </div>
    </div>

    <div class="col-12">
      <div class="admin-form-group">
        <label class="admin-label" :for="prefix + '-9'">The problem</label>
        <textarea :id="prefix + '-9'" :value="modelValue.problem" maxlength="5000" @input="set('problem', ($event.target as HTMLTextAreaElement).value)" class="admin-input" rows="3" placeholder="What was broken, slow, or missing before this existed?"></textarea>
      </div>
    </div>
    <div class="col-12">
      <div class="admin-form-group">
        <label class="admin-label" :for="prefix + '-10'">What I built <span class="admin-hint">an empty line starts a new paragraph</span></label>
        <textarea :id="prefix + '-10'" :value="modelValue.approach" maxlength="5000" @input="set('approach', ($event.target as HTMLTextAreaElement).value)" class="admin-input" rows="4" placeholder="The design decisions and what you actually shipped."></textarea>
      </div>
    </div>
    <div class="col-12">
      <div class="admin-form-group">
        <label class="admin-label" :for="prefix + '-11'">Outcome <span class="admin-hint">use anonymized outcomes and approved metrics only</span></label>
        <textarea :id="prefix + '-11'" :value="modelValue.outcome" maxlength="5000" @input="set('outcome', ($event.target as HTMLTextAreaElement).value)" class="admin-input" rows="2"></textarea>
      </div>
    </div>

    <div class="col-md-6">
      <div class="admin-form-group">
        <label class="admin-label" :for="prefix + '-12'">Live URL <span class="admin-hint">link to the running project</span></label>
        <input :id="prefix + '-12'" :value="modelValue.previewUrl" maxlength="1500" @input="set('previewUrl', ($event.target as HTMLInputElement).value)" class="admin-input" placeholder="https://..." />
      </div>
    </div>
    <div class="col-md-6">
      <div class="admin-form-group">
        <label class="admin-label" :for="prefix + '-13'">Repository URL</label>
        <input :id="prefix + '-13'" :value="modelValue.repoUrl" maxlength="1500" @input="set('repoUrl', ($event.target as HTMLInputElement).value)" class="admin-input" placeholder="https://github.com/..." />
      </div>
    </div>

    <div class="col-12">
      <AdminImageField label="Cover image" hint="used in search results and shared links" :model-value="modelValue.thumbnailUrl ?? ''" @update:model-value="set('thumbnailUrl', $event)" />
    </div>
    <div class="col-md-3">
      <div class="admin-form-group">
        <label class="admin-label" :for="prefix + '-15'">Visibility</label>
        <select :id="prefix + '-15'" :value="String(modelValue.active)" @change="set('active', ($event.target as HTMLSelectElement).value === 'true')" class="admin-input">
          <option value="false" :selected="!modelValue.active">Hidden</option>
          <option value="true" :selected="!!modelValue.active">Visible</option>
        </select>
      </div>
    </div>

    <div class="col-12">
      <AdminImageList :model-value="modelValue.imagesRaw ?? ''" @update:model-value="set('imagesRaw', $event)" />
    </div>
    <div class="col-12">
      <AdminPresentationEditor v-if="modelValue.presentation" :value="modelValue.presentation" :slug="String(modelValue.slug ?? '')" :project-type="String(modelValue.projectType ?? '')" />
    </div>
  </div>
</template>

<script setup lang="ts">
const prefix = useId()
const props = defineProps<{ modelValue: any }>()
const emit = defineEmits(['update:modelValue'])

function set(key: string, value: unknown) {
  emit('update:modelValue', { ...props.modelValue, [key]: value })
}
</script>
