<template>
  <details class="editor" open>
    <summary>Category and 3D model</summary>
    <p>The model and its colours appear on the homepage, the Projects page and the case study.</p>
    <div class="look">
      <div>
        <label>3D model<select v-model="value.model" class="admin-input">
          <option :value="undefined">Default ({{ modelNames[defaults.model] }})</option>
          <option v-for="(name, key) in modelNames" :key="key" :value="key">{{ name }}</option>
        </select></label>
        <label>Category for the filter<input v-model="value.category" maxlength="24" class="admin-input" :placeholder="defaults.category" /></label>
        <label>Type of work<input v-model="value.context" maxlength="32" class="admin-input" :placeholder="defaults.context" /></label>
      </div>
      <img :src="'/img/world/model-' + shown + '.webp'" alt="Model preview" width="320" height="260" :style="{ background: modelSky(shown) }" />
    </div>
  </details>
  <details class="editor">
    <summary>Search and sharing</summary>
    <p>Leave fields empty to use the case study defaults. <NuxtLink to="/admin/media" target="_blank">Open media library ↗</NuxtLink></p>
    <label>Search title<input v-model="value.title" maxlength="90" class="admin-input" /></label>
    <label>Search description<textarea v-model="value.description" maxlength="200" class="admin-input" /></label>
    <label>Share image URL<input v-model="value.image" maxlength="500" class="admin-input" /></label>
    <label>Image description<input v-model="value.alt" maxlength="160" class="admin-input" :required="!!value.image" /></label>
  </details>
  <details class="editor">
    <summary>Interactive architecture walkthrough</summary>
    <p>Use a fictional example and three stages. Keep confidential details out of published content.</p>
    <button v-if="!flow" type="button" class="admin-btn admin-btn-secondary" @click="enable">Add sample walkthrough</button>
    <template v-else>
      <label>Example<input v-model="flow.example" maxlength="80" class="admin-input" /></label>
      <label>Question<input v-model="flow.question" maxlength="180" class="admin-input" /></label>
      <label>Engineering trade-off<textarea v-model="flow.consideration" maxlength="500" class="admin-input" /></label>
      <fieldset v-for="(stage,i) in flow.stages" :key="i">
        <legend>Stage {{ i + 1 }}</legend>
        <label>Label<input class="admin-input" v-model="stage.label" maxlength="32" /></label>
        <label>3D object<select v-model="stage.model" class="admin-input">
          <option v-for="(name, key) in models" :key="key" :value="key">{{ name }}</option>
        </select></label>
        <label>Explanation<textarea class="admin-input" v-model="stage.detail" maxlength="500" /></label>
      </fieldset>
      <h3>Playback sequence</h3>
      <div class="event" v-for="(entry,i) in flow.trace" :key="i">
        <select v-model.number="entry.stage" class="admin-input" :aria-label="'Stage for event ' + (i+1)">
          <option v-for="(stage,j) in flow.stages" :key="j" :value="j">{{ stage.label }}</option>
        </select>
        <input class="admin-input" v-model="entry.event" maxlength="160" :aria-label="'Event ' + (i+1)" />
        <button type="button" class="admin-btn admin-btn-secondary" :disabled="flow.trace.length <= 3" @click="flow.trace.splice(i,1)">Remove</button>
      </div>
      <button type="button" class="admin-btn admin-btn-secondary" :disabled="flow.trace.length >= 12" @click="flow.trace.push({stage:2,event:''})">Add event</button>
      <button type="button" class="admin-btn admin-btn-secondary" @click="value.flow = null">Disable walkthrough</button>
      <p role="alert" v-if="!validFlow(flow)">Complete each field, give each stage a unique name and include every stage in playback starting with stage one.</p>
      <div v-else class="preview">
        <strong>{{ flow.question }}</strong>
        <ol><li v-for="(entry,i) in flow.trace" :key="i">{{ flow.stages[entry.stage]?.label }} · {{ entry.event }}</li></ol>
      </div>
    </template>
  </details>
</template>
<script setup lang="ts">
import { validFlow, type Presentation } from '#shared/publishing'
import { walkthrough } from '#shared/architecture'
import { modelNames, projectMeta } from '#shared/projectMeta'
const props = defineProps<{ value: Presentation; slug: string; projectType: string }>()
const defaults = computed(() => projectMeta(props.slug, props.projectType))
const shown = computed(() => props.value.model || defaults.value.model)
const flow = computed(() => props.value.flow)
const models = { terminal: 'Screen', server: 'Server', store: 'Database', pages: 'Documents', index: 'Search index', basket: 'Basket' }
function enable() {
  props.value.flow = structuredClone(walkthrough('azure-devops-mcp-server')!)
}
</script>
<style scoped>
.look { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 320px); gap: 20px; align-items: center; }
.look img { width: 100%; height: auto; border-radius: 12px; }
@media (max-width: 720px) { .look { grid-template-columns: minmax(0, 1fr); } }
.editor { padding-block: 14px; border-top: 1px solid #becaca; margin-block: 12px; overflow-wrap: anywhere; }
summary { font-weight: 700; cursor: pointer; padding: 14px; background: #eef5f3; border-radius: 8px; color: #173f37; }
summary:focus-visible { outline: 3px solid #107265; }
fieldset { border: 1px solid #bfceca; padding: 14px; border-radius: 12px; }
legend { font-weight: 700; font-size: 1rem; width: auto; padding: 4px 8px; }
button { margin: 4px 6px 4px 0; }
p { margin-block: 14px; }
label,fieldset,.preview { display: block; margin-block: 12px; min-width: 0; }
.event { display: grid; gap: 8px; grid-template-columns: minmax(90px,1fr) minmax(0,3fr) auto; margin-block: 12px; }
.event>* { min-width: 0; }
.preview { padding: 16px; background: #13201e; color: #fff; border-radius: 12px; }
@media(max-width:720px){.event{grid-template-columns: minmax(0,1fr)}}
</style>
