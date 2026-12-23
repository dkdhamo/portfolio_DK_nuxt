<template>
  <Transition name="scroll-top-fade">
    <button v-if="visible" class="scroll-top-btn" aria-label="Back to top" @click="scrollToTop">
      ↑
    </button>
  </Transition>
</template>

<script setup lang="ts">
const visible = ref(false)

function onScroll() {
  visible.value = window.scrollY > 300
}

function scrollToTop() {
  document.querySelector<HTMLElement>('.wordmark')?.focus({ preventScroll: true })
  window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
}

onMounted(() => window.addEventListener('scroll', onScroll, { passive: true }))
onUnmounted(() => window.removeEventListener('scroll', onScroll))
</script>

<style scoped>
.scroll-top-btn { position: fixed; bottom: 24px; right: 24px; z-index: 9; width: 46px; height: 46px; border: 1.5px solid #ffffff59; border-radius: 9px; background: #0c1614e6; color: #fff; font-size: 1.25rem; line-height: 1; cursor: pointer; }
.scroll-top-btn:hover { border-color: #fff; }
.scroll-top-fade-enter-from, .scroll-top-fade-leave-to { opacity: 0; }
@media (max-width: 960px) { .scroll-top-btn { display: none; } }
@media (prefers-reduced-motion: no-preference) { .scroll-top-btn, .scroll-top-fade-enter-active, .scroll-top-fade-leave-active { transition: opacity .25s, border-color .15s; } }
</style>
