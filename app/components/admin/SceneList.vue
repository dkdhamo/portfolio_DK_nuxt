<template>
  <section class="admin-card">
    <h2>Project scenes on the homepage</h2>
    <p>Every published project has its own 3D scene. Check the ones visitors should see and move them into order. The group itself moves with “Project scenes” in Page layout.</p>
    <ol>
      <li v-for="(item, i) in list" :key="item.project" :class="{ muted: !item.shown }">
        <label>
          <input type="checkbox" :checked="item.shown" @change="save(list.map(row => row === item ? { ...row, shown: !row.shown } : row), item, item.shown ? 'hidden' : 'shown')" />
          <span>{{ titles[item.project] }}<small v-if="stopOf(item.project)">Also shown in the stop “{{ stopOf(item.project) }}”</small></span>
        </label>
        <button type="button" :disabled="!i" :aria-label="'Move ' + titles[item.project] + ' up'" @click="move(i, -1)">↑</button>
        <button type="button" :disabled="i === list.length - 1" :aria-label="'Move ' + titles[item.project] + ' down'" @click="move(i, 1)">↓</button>
      </li>
    </ol>
    <p v-if="!list.length">Publish a project first.</p>
    <p v-else-if="home.layout.blocks.homepage.hidden.includes('scenes')" class="warn">The whole group is hidden now. Check “Project scenes” in Page layout to show it.</p>
    <button type="button" class="admin-btn admin-btn-secondary" :disabled="!home.scenes.length" @click="home.scenes = []; notice = 'Automatic order restored in this draft'">Use the automatic order</button>
    <p class="help">Automatic order follows Projects and leaves out what another stop already shows. The model and the steps of each scene come from <NuxtLink to="/admin/projects">Projects</NuxtLink>.</p>
    <span role="status" class="sr-only">{{ notice }}</span>
  </section>
</template>

<script setup lang="ts">
import type { Homepage } from '#shared/home'
import { visible } from '#shared/layout'
import { stopKeys } from '#shared/journey'
import { projectScenes, type SceneChoice } from '#shared/scenes'
const props = defineProps<{ home: Homepage; projects: { slug: string; title: string }[] }>()
const notice = ref('')
const titles = computed(() => Object.fromEntries(props.projects.map(project => [project.slug, project.title])))
const shownStops = computed(() => visible(props.home.layout, 'homepage'))
const list = computed(() => projectScenes(props.home.scenes, props.projects.map(project => project.slug), props.home.stops, shownStops.value))
const stopOf = (slug: string) => stopKeys.filter(key => shownStops.value.includes(key) && props.home.stops[key].project === slug).map(key => props.home.stops[key].label).join('” and “')
/** Choices for projects that are unpublished right now are kept for later. */
function save(next: SceneChoice[], item: SceneChoice, what: string) {
  props.home.scenes = [...next, ...props.home.scenes.filter(row => !titles.value[row.project])]
  notice.value = titles.value[item.project] + ' ' + what
}
function move(i: number, offset: number) {
  const next = [...list.value], [item] = next.splice(i, 1)
  next.splice(i + offset, 0, item!)
  save(next, item!, 'moved to position ' + (i + offset + 1))
}
</script>

<style scoped>
h2 { font-weight: 600; font-size: 1.1rem; }
ol { list-style: none; margin: 14px 0; padding: 0; }
li { display: grid; grid-template-columns: minmax(0, 1fr) 44px 44px; align-items: center; gap: 6px; border-bottom: 1px solid #dce5e2; padding-block: 8px; }
label { display: flex; align-items: center; gap: 12px; margin: 0; min-height: 44px; cursor: pointer; font-weight: 600; }
input { flex: none; width: 20px; height: 20px; margin: 0; accent-color: #275d54; }
li button { min-height: 44px; background: #edf4f1; border: 1px solid #bfd2cb; border-radius: 10px; font-size: 19px; color: #12473e; }
li button:disabled { opacity: .42; }
li button:enabled:hover { background: #c7e5dc; }
small { display: block; font-weight: 450; }
.muted, small { color: #566963; }
.warn { color: #864029; font-weight: 600; }
.help { margin: 12px 0 0; }
:focus-visible { outline: 3px solid #107265; outline-offset: 3px; }
</style>
