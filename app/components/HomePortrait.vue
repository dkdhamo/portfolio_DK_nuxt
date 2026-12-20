<template>
  <div class="portrait" @pointermove="tilt" @pointerleave="reset" :class="{ silhouette: useCutout }">
    <svg class="scale" viewBox="0 0 400 400" aria-hidden="true">
      <circle cx="200" cy="200" r="182" fill="none" stroke="#c2d4c9" stroke-width="7" stroke-dasharray="1 9" />
      <g fill="none" stroke="#ff9b55">
        <path d="M38 146A171 171 0 0 1 157 35" stroke-width="2" />
        <path d="M25 203A175 175 0 0 0 72 321" stroke-width="5" stroke-dasharray="1 9"/>
        <circle cx="38" cy="146" r="5" fill="#152221" />
      </g>
      <g class="needle">
      <path d="M200 18A182 182 0 0 1 382 200" fill="none" stroke="var(--brand)" stroke-width="3"/>
      <path d="M373 203h18l-9 12Z" fill="var(--brand)"/>
      </g>
    </svg>
    <!-- This outline follows the bundled photograph only. Custom CMS photos use a round frame. -->
    <svg v-if="useCutout" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id="dk-photo" clipPathUnits="objectBoundingBox">
          <path transform="scale(.001)" d="
            M0 706 Q28 656 81 642 L95 619 Q99 610 154 602 L165 588
            Q165 546 153 532 Q139 509 148 462 L144 433 L146 356
            Q139 304 150 268 Q157 232 165 195 Q168 174 189 130
            Q185 106 216 96 L238 71 L266 48 L285 39
            L326 33 L410 25 L447 35 L475 31 L505 18
            Q567 -3 601 17 Q643 35 658 66 Q689 114 696 161
            Q721 194 708 241 L717 289 L714 301 L725 354
            Q774 368 773 402 Q766 468 748 488 Q737 500 705 497
            Q712 535 696 593 Q697 620 684 653
            Q679 703 660 731 Q649 753 624 764 L639 762
            Q651 786 707 806 Q775 833 796 882 Q829 943 841 1000 H0Z" />
        </clipPath>
      </defs>
    </svg>
    <div class="frame">
      <img v-if="photo.startsWith('/api/media/')" class="portrait-image" :src="photo" :alt="name" width="900" height="900" fetchpriority="high" />
      <NuxtImg v-else
        class="portrait-image"
        :src="photo"
        :alt="name"
        width="900"
        height="900"
        :sizes="portraitSizes"
        densities="1x 2x"
        format="webp"
        :quality="quality"
        loading="eager"
        fetchpriority="high"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{ src?: string | null; name: string }>()
function tilt(event: PointerEvent) {
  if (event.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const el = event.currentTarget as HTMLElement
  const rect = el.getBoundingClientRect()
  el.style.setProperty('--yaw', ((event.clientX - rect.left) / rect.width - .5) * 30 + 'deg')
  el.style.setProperty('--pitch', (.5 - (event.clientY - rect.top) / rect.height) * 26 + 'deg')
  el.style.setProperty('--dx', ((event.clientX - rect.left) / rect.width - .5) * 18 + 'px')
  el.style.setProperty('--dy', ((event.clientY - rect.top) / rect.height - .5) * 14 + 'px')
}
function reset(event: PointerEvent) {
  const el = event.currentTarget as HTMLElement
  el.style.removeProperty('--yaw')
  el.style.removeProperty('--pitch')
  el.style.removeProperty('--dx')
  el.style.removeProperty('--dy')
}
const quality = 76
const portraitSizes = '210px sm:280px md:41vw xl:580px'
const original = '/img/blog/edited_pp.jpg'
const photo = computed(() => props.src || original)
const useCutout = computed(() => photo.value === original)

// Prioritize the same responsive candidate as the image, including on high-DPI phones.
const image = useImage()
useHead(() => {
  if (photo.value.startsWith('/api/media/')) return {}
  const { sizes, srcset } = image.getSizes(photo.value, {
    sizes: portraitSizes, densities: '1x 2x',
    modifiers: { width: 900, height: 900, format: 'webp', quality },
  })
  return { link: [{ rel: 'preload', as: 'image', imagesizes: sizes, imagesrcset: srcset, fetchpriority: 'high' }] }
})
</script>

<style scoped>
.portrait {
  position: relative;
  isolation: isolate;
  overflow: clip;
  width: 100%;
  aspect-ratio: 1;
}
.scale { width: 100%; height: 100%; opacity: .72; z-index: -1; }
.portrait > svg { position: absolute; }
.portrait::before, .portrait::after {
  content: '';
  position: absolute;
  inset: 8%;
  border-radius: 50%;
  z-index: -1;
}
.portrait::before { background: repeating-linear-gradient(0deg, #0002 0 1px, transparent 1px 5px), var(--brand); }
.portrait::after {
  border: 1px solid #ff812db3;
  transform: translate(4%, -6%);
  transition: transform .5s cubic-bezier(.2,.75,.3,1);
}
.frame { position: absolute; inset: 10% 8% 6%; overflow: hidden; border-radius: 50%; }
.portrait-image { width: 100%; height: 100%; object-fit: cover; display: block; }
.silhouette .portrait-image { clip-path: url(#dk-photo); }
.silhouette .frame {
  inset: 0;
  border-radius: 0;
  mask-image: linear-gradient(to right, transparent, #000 7%);
}
@media (min-width: 761px) {
  .silhouette { mask-image: linear-gradient(#000 78%, transparent 99%); }
}
@media (hover: hover) and (prefers-reduced-motion: no-preference) {
  .scale, .portrait::before, .frame { transition: translate .22s ease-out; }
  .scale { transform:perspective(600px) rotateY(var(--yaw,0deg)) rotateX(var(--pitch,0deg)); transition:transform .24s ease-out, translate .22s ease-out; translate: var(--dx,0px) var(--dy,0px); }
  .portrait::before { translate: calc(var(--dx,0px) * .55) calc(var(--dy,0px) * .55); }
  .frame { translate: calc(var(--dx,0px) * -.35) calc(var(--dy,0px) * -.35); }
  .portrait:hover::after { transform: translate(6%, -4%); }
}
@media (max-width: 760px) {
  .portrait { width: clamp(132px, 41vw, 205px); margin-inline: auto; }
  .silhouette .frame { inset: 7%; border-radius: 50%; mask-image: none; }
  .silhouette .portrait-image { transform: translateY(4%); }
}
@media (prefers-reduced-motion: no-preference) {
  .needle { transform-origin: center; animation: calibrate .95s var(--motion); }
  @keyframes calibrate { from { transform: rotate(-112deg); } }
  .scale circle { animation: register .72s var(--motion); }
  @keyframes register { from { stroke-dashoffset: 54; stroke-width: 1; } }
  @supports (animation-timeline: view()) {
    .scale {
      animation: track linear both;
      animation-timeline: view();
      animation-range: exit 0% exit 96%;
    }
    @keyframes track { to { rotate: 68deg; } }
  }
  .portrait::before { animation: print-disc .54s cubic-bezier(.2,.75,.25,1); }
  @keyframes print-disc { from { clip-path: inset(100% 0 0); } to { clip-path: inset(0); } }
}
</style>
