<template>
  <div class="error-page">
    <div class="error-inner text-center">
      <div class="error-code">{{ error?.statusCode || 500 }}</div>
      <h1 class="error-msg">{{ error?.statusCode === 404 ? 'Page not found.' : 'Something went wrong.' }}</h1>
      <p v-if="error?.statusCode === 404" class="open-sans-font mt-3">The page you are looking for doesn't exist or has been moved.</p>
      <p v-else class="open-sans-font mt-3">Please try again in a moment.</p>
      <button class="btn btn-about mt-4" @click="clearError({ redirect: '/' })">Back to Home</button>
    </div>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{ error: { statusCode?: number; message?: string } | null }>()
const { error } = toRefs(props)
</script>

<style scoped>
.error-page { background: #101515; padding: 24px; }
.error-page .error-code { color: #ff914e; font: 600 1.15rem monospace; }
.error-page .error-msg { font-size: clamp(1.8rem, 4vw, 2.6rem); text-transform: none; letter-spacing: -.035em; margin: 18px 0; }
.error-page .btn { font-size: 1rem; border-radius: 4px; text-transform: none; }
</style>
