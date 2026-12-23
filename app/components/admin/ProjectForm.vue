<template>
  <div class="row">
    <div class="col-md-6">
      <div class="admin-form-group">
        <label class="admin-label" :for="prefix + '-1'">Title</label>
        <input :id="prefix + '-1'" :value="modelValue.title" @input="set('title', ($event.target as HTMLInputElement).value)" class="admin-input" placeholder="Project title" />
      </div>
    </div>
    <div class="col-md-3">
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
    <div class="col-md-3">
      <div class="admin-form-group">
        <label class="admin-label" :for="prefix + '-3'">Order</label>
        <input :id="prefix + '-3'" type="number" :value="modelValue.sortOrder" @input="set('sortOrder', parseInt(($event.target as HTMLInputElement).value) || 0)" class="admin-input" />
      </div>
    </div>

    <div class="col-md-6">
      <div class="admin-form-group">
        <label class="admin-label" :for="prefix + '-4'">Slug <span class="admin-hint">URL: /portfolio/&lt;slug&gt; — leave blank to derive from the title</span></label>
        <input :id="prefix + '-4'" :value="modelValue.slug" @input="set('slug', ($event.target as HTMLInputElement).value)" class="admin-input" placeholder="azure-devops-mcp-server" />
      </div>
    </div>
    <div class="col-md-4">
      <div class="admin-form-group">
        <label class="admin-label" :for="prefix + '-5'">Context / Client</label>
        <input :id="prefix + '-5'" :value="modelValue.client" @input="set('client', ($event.target as HTMLInputElement).value)" class="admin-input" placeholder="Internal tooling" />
      </div>
    </div>
    <div class="col-md-2">
      <div class="admin-form-group">
        <label class="admin-label" :for="prefix + '-6'">Year</label>
        <input :id="prefix + '-6'" :value="modelValue.year" @input="set('year', ($event.target as HTMLInputElement).value)" class="admin-input" placeholder="2025" />
      </div>
    </div>

    <div class="col-12">
      <div class="admin-form-group">
        <label class="admin-label" :for="prefix + '-7'">Stack</label>
        <input :id="prefix + '-7'" :value="modelValue.tools" @input="set('tools', ($event.target as HTMLInputElement).value)" class="admin-input" placeholder="TypeScript, Node.js, Azure DevOps REST API" />
      </div>
    </div>

    <div class="col-12">
      <div class="admin-form-group">
        <label class="admin-label" :for="prefix + '-8'">Summary <span class="admin-hint">one line, shown on the work index card</span></label>
        <input :id="prefix + '-8'" :value="modelValue.summary" @input="set('summary', ($event.target as HTMLInputElement).value)" class="admin-input" />
      </div>
    </div>

    <div class="col-12">
      <div class="admin-form-group">
        <label class="admin-label" :for="prefix + '-9'">The problem</label>
        <textarea :id="prefix + '-9'" :value="modelValue.problem" @input="set('problem', ($event.target as HTMLTextAreaElement).value)" class="admin-input" rows="3" placeholder="What was broken, slow, or missing before this existed?"></textarea>
      </div>
    </div>
    <div class="col-12">
      <div class="admin-form-group">
        <label class="admin-label" :for="prefix + '-10'">What I built</label>
        <textarea :id="prefix + '-10'" :value="modelValue.approach" @input="set('approach', ($event.target as HTMLTextAreaElement).value)" class="admin-input" rows="4" placeholder="The design decisions and what you actually shipped."></textarea>
      </div>
    </div>
    <div class="col-12">
      <div class="admin-form-group">
        <label class="admin-label" :for="prefix + '-11'">Outcome <span class="admin-hint">use anonymized outcomes and approved metrics only</span></label>
        <textarea :id="prefix + '-11'" :value="modelValue.outcome" @input="set('outcome', ($event.target as HTMLTextAreaElement).value)" class="admin-input" rows="2"></textarea>
      </div>
    </div>

    <div class="col-md-6">
      <div class="admin-form-group">
        <label class="admin-label" :for="prefix + '-12'">Live URL <span class="admin-hint">link to the running project</span></label>
        <input :id="prefix + '-12'" :value="modelValue.previewUrl" @input="set('previewUrl', ($event.target as HTMLInputElement).value)" class="admin-input" placeholder="https://..." />
      </div>
    </div>
    <div class="col-md-6">
      <div class="admin-form-group">
        <label class="admin-label" :for="prefix + '-13'">Repository URL</label>
        <input :id="prefix + '-13'" :value="modelValue.repoUrl" @input="set('repoUrl', ($event.target as HTMLInputElement).value)" class="admin-input" placeholder="https://github.com/..." />
      </div>
    </div>

    <div class="col-md-9">
      <div class="admin-form-group">
        <label class="admin-label" :for="prefix + '-14'">Thumbnail Image URL</label>
        <input :id="prefix + '-14'" :value="modelValue.thumbnailUrl" @input="set('thumbnailUrl', ($event.target as HTMLInputElement).value)" class="admin-input" placeholder="/img/... or https://..." />
      </div>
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
      <div class="admin-form-group">
        <label class="admin-label" :for="prefix + '-16'">Gallery Images <span class="admin-hint">one URL per line, shown on the case study page</span></label>
        <textarea :id="prefix + '-16'" :value="modelValue.imagesRaw" @input="set('imagesRaw', ($event.target as HTMLTextAreaElement).value)" class="admin-input" rows="3" placeholder="/img/projects/one.png&#10;/img/projects/two.png"></textarea>
      </div>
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
