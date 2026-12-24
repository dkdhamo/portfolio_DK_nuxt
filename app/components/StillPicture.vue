<template>
  <div class="still" :class="{ tinted: eager || loaded }">
    <img ref="picture" :src="file" alt="" :width="width" :height="height" :loading="eager ? 'eager' : 'lazy'" :fetchpriority="urgent ? 'high' : undefined" decoding="async" @load="loaded = true" />
    <i :style="{ '--mask': `url(${file.replace('.webp', '-tint.webp')})` }" />
  </div>
</template>

<script setup lang="ts">
/**
 * The still picture of a 3D scene. Parts in the accent colour are pale in the picture.
 * A second, small picture marks them, so they always follow the theme.
 */
const props = defineProps<{ name: string; width: number; height: number; eager?: boolean; urgent?: boolean }>()
const file = computed(() => '/img/scenes/' + props.name + '.webp')
const picture = ref<HTMLImageElement>()
const loaded = ref(false)
onMounted(() => { if (picture.value?.complete) loaded.value = true })
</script>

<style scoped>
.still { position: relative; isolation: isolate; }
img { display: block; width: 100%; height: 100%; object-fit: var(--fit, contain); }
i { display: none; position: absolute; inset: 0; background: linear-gradient(var(--brand, #ff914e) 0 100%); mix-blend-mode: multiply; mask: var(--mask) center / var(--fit, contain) no-repeat; }
.tinted i { display: block; }
@media (scripting: none) { i { display: block; } }
</style>
