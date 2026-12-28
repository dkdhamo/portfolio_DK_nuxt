<template>
  <!--
    Vercel's image optimizer rejects SVG, and project covers for backend work
    are hand-drawn SVGs. Serve those directly and let raster screenshots go
    through @nuxt/image as normal.
  -->
  <img
    v-if="isVector || src.startsWith('/api/media/')"
    :src="src"
    :alt="alt"
    :width="width"
    :height="height"
    :loading="loading"
    :fetchpriority="fetchpriority"
    decoding="async"
  />
  <NuxtImg
    v-else
    :src="src"
    :alt="alt"
    :width="width"
    :height="height"
    :loading="loading"
    :fetchpriority="fetchpriority"
    :sizes="sizes"
    format="webp"
    :quality="quality"
  />
</template>

<script setup lang="ts">
const props = withDefaults(defineProps<{
  src: string
  alt: string
  width: number
  /** Leave it out to keep the shape of the file. */
  height?: number
  loading?: 'lazy' | 'eager'
  fetchpriority?: 'high' | 'low' | 'auto'
  quality?: number
  /** Width on the page per screen width, such as "132px 600px:210px". */
  sizes?: string
}>(), {
  loading: 'lazy',
  fetchpriority: 'auto',
  quality: 80,
})

const isVector = computed(() => /\.svg(\?|$)/i.test(props.src || ''))
</script>
