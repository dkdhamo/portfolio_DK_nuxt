<template>
  <div class="model-view" :class="{ ready }" aria-hidden="true" v-on="events" @click.capture="click" @dragstart.prevent>
    <img :src="'/img/world/model-' + model + '.webp'" alt="" width="640" height="520" :loading="eager ? 'eager' : 'lazy'" decoding="async" />
    <canvas ref="surface" />
  </div>
</template>

<script setup lang="ts">
import type { ProjectModel } from '#shared/projectMeta'
const props = defineProps<{ model: ProjectModel; eager?: boolean }>()
const surface = ref<HTMLCanvasElement>()
const { ready, events, click } = useView({ canvas: surface, make: scenes => scenes.modelScenery(props.model, modelTones[props.model]) })
</script>

<style scoped>
.model-view { position: relative; touch-action: pan-y; cursor: grab; user-select: none; }
.model-view:active { cursor: grabbing; }
img, canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
img { object-fit: contain; }
.ready img { visibility: hidden; }
</style>
