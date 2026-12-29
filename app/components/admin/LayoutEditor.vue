<template>
  <section class="admin-card builder">
    <h2>Page layout</h2>
    <p>Choose a page or area. Move items into reading order and uncheck items to hide them. Changes apply to all screen sizes.</p>
    <label for="group" class="admin-label">Editing</label>
    <select id="group" v-model="group" class="admin-input">
      <option v-for="key in groupKeys" :key="key" :value="key">{{ groupNames[key] }}</option>
    </select>
    <div class="map" aria-label="Visible items in reading order">
      <span v-for="(key,i) in visible(layout, group)" :key="key">{{ i+1 }} · {{ title(key) }}</span>
    </div>
    <ol>
      <li v-for="(key,index) in current.order" :key="key" :class="{muted:current.hidden.includes(key)}">
        <label>
          <input type="checkbox" :disabled="locked(key)" :checked="!current.hidden.includes(key)" @change="toggle(key)" />
          <span>{{ title(key) }}<small v-if="fixed[group]?.includes(key)">Required</small></span>
        </label>
        <button type="button" :disabled="!index" :aria-label="'Move '+title(key)+' up'" @click="move(index,-1)">↑</button>
        <button type="button" :disabled="index===current.order.length-1" :aria-label="'Move '+title(key)+' down'" @click="move(index,1)">↓</button>
      </li>
    </ol>
    <div class="actions">
      <button type="button" class="admin-btn admin-btn-secondary" @click="reset">Reset this area</button>
      <NuxtLink :to="page" target="_blank">View published page ↗</NuxtLink>
    </div>
    <span role="status" class="sr-only">{{ notice }}</span>
    <p class="help">{{ hint }}</p>
  </section>
  <details class="admin-card">
    <summary>Headings, buttons and site text</summary>
    <p>Changes here are published together with your layout.</p>
    <label v-for="key in copyKeys" :key="key" class="admin-label">
      {{ fieldNames[key] || title(key) }}
      <textarea v-if="textDefaults[key].length > 90" v-model="layout.copy[key]" rows="4" class="admin-input" maxlength="500" required />
      <input v-else v-model="layout.copy[key]" class="admin-input" maxlength="90" required />
    </label>
  </details>
</template>
<script setup lang="ts">
import { groupNames, groupKeys, groups, fixed, visible, copyKeys, textDefaults, type Group, type Layout } from '#shared/layout'
const props = defineProps<{layout:Layout}>()
const group = ref<Group>('homepage')
const current = computed(() => props.layout.blocks[group.value])
const notice = ref('')
const names:Record<string,string> = {
  scenes:'Project scenes', intro:'Introduction', search:'Large search', workers:'Event workers', tests:'Online exam', ai:'AI tools', connect:'Contact', hero:'Hero',
  bio:'Biography', timeline:'Work and education', filters:'Category filters',
  path:'Architecture stages', technology:'Technology stack', artwork:'Image or model', next:'Next project',
  diagram:'3D walkthrough', story:'Engineering story', example:'Interactive example', channels:'Contact details',
  form:'Message form', portfolio:'Projects', linkedin:'LinkedIn', github:'GitHub', identity:'Name and alias', links:'Contact, resume and profile links', projects:'Projects',
}
const fieldNames:Record<string,string> = {
  name:'Name field',email:'Email field',subject:'Optional subject field',message:'Message field',
  ask:'Label above the request box', launch:'Request button', projects:'Projects button', contact:'Contact button',
  work:'Projects heading', reply:'Contact stop heading', replyNote:'Contact stop text', expertise:'Skills heading', experience:'Experience heading',
  about:'About link', portfolioIntro:'Projects introduction', talk:'Contact heading',
  note:'Contact introduction',send:'Send button',identity:'Footer name',alias:'Footer alias',copyright:'Copyright after year',
}
const title = (key:string) => names[key] || key.charAt(0).toUpperCase()+key.slice(1)
const page = computed(() => {
  if (['about','profile','timeline'].includes(group.value)) return '/about'
  if (['contact','fields'].includes(group.value)) return '/contact'
  if (['portfolio','card','details','study','story'].includes(group.value)) return '/portfolio'
  return '/'
})
const hint = computed(() => {
  if(group.value==='fields') return 'Name, email and message are required. The subject line can be hidden.'
  if(group.value==='hero') return 'Choose whether your photo appears above or below the introduction.'
  if(group.value==='navigation') return 'The same order applies to the desktop links and mobile navigation bar.'
  if(group.value==='footer') return 'The homepage leaves out the links, because its last stop already shows them.'
  if(group.value==='homepage') return 'Each item is one stop of the journey, with its own 3D scene. Choose the projects inside “Project scenes” below. The question field on the first screen needs the stop with the AI tools, which answers it.'
  if(['card','details','study','story'].includes(group.value)) return 'This sets the common layout. Edit individual content and display order in Projects.'
  return 'At least one item stays visible. An item without content may be omitted. Hidden content remains public data.'
})
function locked(key:string) {
  return fixed[group.value]?.includes(key) || (!current.value.hidden.includes(key) && visible(props.layout,group.value).length===1)
}
function toggle(key:string) {
  const hidden=current.value.hidden
  current.value.hidden=hidden.includes(key)?hidden.filter(k=>k!==key):[...hidden,key]
  notice.value=title(key)+(current.value.hidden.includes(key)?' hidden':' shown')
}
function move(i:number,offset:number) {
  const list=current.value.order
  const item=list.splice(i,1)[0]!
  list.splice(i+offset,0,item)
  notice.value=title(item)+' moved to position '+(i+offset+1)
}
function reset() {
  props.layout.blocks[group.value]={order:[...groups[group.value]],hidden:[]}
  notice.value='Default layout restored in this draft'
}
</script>
<style scoped>
.builder h2 { font-size:1.2rem; font-weight:700; }
.builder p { color:#455e58; font-size:15px; line-height:1.5; }
.map,.actions { display:flex; flex-wrap:wrap; gap:8px; align-items:center; }
.map { border-radius:12px; padding:14px; background:#112927; }
.map span { color:#fff; font-size:14px; padding:6px 10px; background:#264643; border-radius:7px; }
.map span:first-child { background:var(--brand); color:#152321; }
ol { list-style:none; margin:14px 0; padding:0; }
li { display:grid; grid-template-columns:minmax(0,1fr) 44px 44px; align-items:center; gap:6px; border-bottom:1px solid #dce5e2; padding-block:8px; }
li label { display:flex; align-items:center; gap:10px; margin:0; min-height:44px; cursor:pointer; font-weight:600; }
li input { flex:none; }
li button { background:#edf4f1; border:1px solid #bfd2cb; border-radius:10px; font-size:19px; color:#12473e; }
li button:disabled { opacity:.42; }
li button:enabled:hover { background:#c7e5dc; }
small { display:block; }
.muted,small { color:#566963; }
.actions { justify-content:space-between; }
.actions a { padding-block:12px; }
.help { margin:10px 0 0; }
</style>
