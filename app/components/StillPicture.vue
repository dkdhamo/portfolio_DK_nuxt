<template>
  <div class="still" data-allow-mismatch="class" :class="{ tinted: eager || loaded, phone }" :style="{ '--shape': width / height, '--wide': `url(${file()})`, '--narrow': phone ? `url(${file('-phone')})` : undefined }">
    <div class="frame">
      <picture>
        <source v-if="phone" media="(max-width: 599px), (max-width: 899px) and (min-height: 521px), (max-width: 1100px) and (max-aspect-ratio: 4/5)" :srcset="file('-phone')" />
        <img ref="picture" :src="file()" alt="" crossorigin="anonymous" :loading="eager ? 'eager' : 'lazy'" :fetchpriority="urgent ? 'high' : undefined" decoding="sync" @load="loaded = true" @error="broken" />
      </picture>
      <i />
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * The still picture of a 3D scene. Each file holds two pictures of the same size, one below the other.
 * The upper one is what visitors see, with pale parts where the accent colour belongs. The lower one marks these parts,
 * so they always follow the theme. `phone` means that a version with larger labels exists for the band above the text.
 */
const props = defineProps<{ name: string; width: number; height: number; eager?: boolean; urgent?: boolean; phone?: boolean }>()
const file = (end = '') => `/img/stills/${props.name}${end}.webp`
const picture = ref<HTMLImageElement>()
/** The mark waits for the picture. Otherwise every mark on the page would load at once. */
const loaded = ref(false)
/** Without a connection there is no picture. An empty place looks better than the browser's sign for it. */
const broken = (event: Event) => { (event.target as HTMLElement).style.visibility = 'hidden' }
onMounted(() => { if (picture.value?.complete && picture.value.naturalWidth) loaded.value = true })
// A picture that arrives before this script gets its colour at once too.
if (import.meta.server) useHead({ script: [{ key: 'still', tagPosition: 'head', innerHTML: "document.addEventListener('load',e=>e.target.closest?.('.still')?.classList.add('tinted'),!0)" }] })
</script>

<style scoped>
.still { --file: var(--wide); --ratio: var(--shape); container-type: size; isolation: isolate; display: grid; place-content: center; }
.frame { position: relative; overflow: hidden; width: min(100cqw, 100cqh * var(--ratio)); aspect-ratio: var(--ratio); }
img { display: block; width: 100%; height: 200%; }
picture { display: contents; }
i { display: none; position: absolute; inset: 0; background: linear-gradient(var(--brand, #ff914e) 0 100%); mix-blend-mode: multiply; mask: var(--file) 0 100% / 100% 200% no-repeat; }
.tinted i { display: block; }
@media (scripting: none) { i { display: block; } }
@media (max-width: 599px), (max-width: 899px) and (min-height: 521px), (max-width: 1100px) and (max-aspect-ratio: 4/5) { .phone { --file: var(--narrow); --ratio: 1.5; } }
</style>
