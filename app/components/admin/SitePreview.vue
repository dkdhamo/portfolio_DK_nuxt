<template>
  <section class="site-preview" aria-label="Preview">
    <div class="bar">
      <strong>Preview <small>only you can see these edits</small></strong>
      <slot />
      <button v-for="(name, size) in sizes" :key="size" type="button" class="admin-btn admin-btn-secondary" :aria-pressed="width === size" @click="width = size">{{ name }}</button>
    </div>
    <div ref="stage" class="stage" :style="{ height: height * scale + 'px' }">
      <iframe ref="frame" :key="path" :src="path + '?preview'" title="Page preview" :style="{ width: inner + 'px', height: height + 'px', transform: `scale(${scale})`, marginLeft: Math.max(0, (room - inner * scale) / 2) + 'px' }" />
    </div>
  </section>
</template>
<script setup lang="ts">
/** Shows the real page with unsaved content. `content` replaces the page's own data, key by key. */
const props = defineProps<{ path: string; content: Record<string, unknown> }>()
const sizes = { desktop: 'Desktop', phone: 'Phone' }
const width = ref<keyof typeof sizes>('desktop')
const frame = ref<HTMLIFrameElement>()
const stage = ref<HTMLElement>()
const room = ref(900)
const inner = computed(() => width.value === 'phone' ? 390 : 1280)
const height = computed(() => width.value === 'phone' ? 760 : 800)
const scale = computed(() => Math.min(1, room.value / inner.value))
const send = () => frame.value?.contentWindow?.postMessage({ type: 'dk-preview', content: JSON.parse(JSON.stringify(props.content)) }, location.origin)
function ready(event: MessageEvent) {
  if (event.origin === location.origin && event.source === frame.value?.contentWindow && event.data?.type === 'dk-preview-ready') send()
}
let wait: ReturnType<typeof setTimeout> | undefined
watch(() => props.content, () => { clearTimeout(wait); wait = setTimeout(send, 250) }, { deep: true })
let measure: ResizeObserver | undefined
onMounted(() => {
  addEventListener('message', ready)
  measure = new ResizeObserver(() => { room.value = stage.value?.clientWidth ?? 900 })
  measure.observe(stage.value!)
})
onBeforeUnmount(() => { clearTimeout(wait); removeEventListener('message', ready); measure?.disconnect() })
</script>
<style scoped>
.site-preview { border: 1px solid #98b5ab; border-radius: 14px; overflow: hidden; background: #fff; margin-block: 16px; }
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 10px 14px; }
.bar strong { margin-right: auto; } .bar small { font-weight: 400; color: #4d625c; margin-left: 8px; font-size: .875rem; }
.bar [aria-pressed=true] { background: #12473e; color: #fff; }
.stage { overflow: hidden; background: #22302d; }
iframe { border: 0; transform-origin: 0 0; display: block; }
</style>
