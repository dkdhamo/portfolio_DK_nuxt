<template>
  <section :id="name" class="stop" :class="{ first }" :data-stop="name" :style="{ '--sky': sky }" :aria-labelledby="name + '-title'">
    <div class="view" aria-hidden="true">
      <img :src="'/img/world/' + name + '.webp'" alt="" width="900" height="760"
        :loading="first ? 'eager' : 'lazy'" :fetchpriority="first ? 'high' : undefined" decoding="async" />
      <p v-if="hint" class="hint">{{ hint }}</p>
    </div>
    <div class="panel"><slot /></div>
  </section>
</template>

<script setup lang="ts">
import { skies } from '~/utils/skies'
const props = defineProps<{ name: string; hint?: string; first?: boolean }>()
const sky = computed(() => skies[props.name])
</script>
