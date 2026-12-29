<template>
  <div class="scene-view" :class="{ ready }" aria-hidden="true">
    <StillPicture :name="poster" :width="640" :height="high ? 560 : 480" :phone="phone" />
    <canvas ref="surface" v-on="events" @click.capture="click" @dragstart.prevent />
    <div ref="tags" class="tags" />
    <p v-if="ready && tip" class="tip"><TouchText :text="tip" /></p>
  </div>
</template>

<script setup lang="ts">
import type { Scenery } from '~/world/viewer'
const props = defineProps<{ poster: string; phone?: boolean; /** The picture is 8:7 instead of 4:3. */ high?: boolean; make: (scenes: typeof import('~/world/scenery')) => Scenery; tip?: string }>()
const emit = defineEmits<{ pick: [part: number] }>()
const surface = ref<HTMLCanvasElement>()
const tags = ref<HTMLElement>()
const { ready, events, click, wake } = useView({ canvas: surface, tags, make: scenes => props.make(scenes), pick: part => emit('pick', part) })
defineExpose({ wake })
</script>

<style scoped>
.scene-view { position: relative; }
.scene-view .still, canvas, .tags { position: absolute; inset: 0; width: 100%; height: 100%; }
canvas { touch-action: pan-y; cursor: grab; }
.ready .still, .scene-view:not(.ready) .tags { visibility: hidden; }
.tags { overflow: hidden; pointer-events: none; }
.tags :deep(span) { position: absolute; left: 0; top: 0; max-width: min(24em, 100% - 12px); overflow: hidden; white-space: nowrap; text-overflow: ellipsis; padding: 4px 10px; border-radius: 5px; background: rgb(var(--shade-rgb) / .85); color: var(--paper); font-size: .8125rem; font-weight: 550; }
.tip { position: absolute; bottom: 0; left: 50%; translate: -50%; width: max-content; max-width: 96%; margin: 0; padding: 5px 12px; border-radius: 5px; background: rgb(var(--shade-rgb) / .85); color: var(--paper); font-size: .875rem; line-height: 1.4; text-align: center; pointer-events: none; }
</style>
