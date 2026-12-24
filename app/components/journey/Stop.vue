<template>
  <section :id="name" class="stop" :class="{ first }" :data-stop="name" :style="{ '--sky': sky }" :aria-labelledby="name + '-title'">
    <div class="view" aria-hidden="true">
      <StillPicture :name="name" :width="900" :height="776" :eager="first" :urgent="first" />
      <p v-if="hint" class="hint">{{ hint }}</p>
    </div>
    <div class="panel"><slot /></div>
  </section>
</template>

<script setup lang="ts">
const props = defineProps<{ name: string; hint?: string; first?: boolean }>()
const sky = computed(() => skyOf(props.name))
</script>
