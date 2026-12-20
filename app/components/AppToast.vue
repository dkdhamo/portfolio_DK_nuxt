<template>
  <Teleport to="body">
    <div class="toast-stack" aria-live="polite">
      <TransitionGroup name="toast">
        <div
          v-for="toast in toasts"
          :key="toast.id"
          class="toast-item"
          :class="toast.type"
        >
          <span class="toast-icon" aria-hidden="true">{{ toast.type === 'success' ? '✓' : toast.type === 'error' ? '×' : 'ⓘ' }}</span>
          {{ toast.message }}
          <button type="button" class="toast-dismiss" aria-label="Dismiss notification" @click="remove(toast.id)">×</button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
const { toasts, remove } = useToast()
</script>

<style scoped>
.toast-dismiss { flex:none; color:inherit; background:transparent; border:none; border-radius:8px; width:44px; min-height:44px; font-size:1.4rem; margin:-7px; cursor:pointer; }
.toast-dismiss:focus-visible { outline:2px solid currentColor; }
@media(prefers-reduced-motion:no-preference) {
  .toast-dismiss { transition:rotate .25s, background .2s; }
  .toast-dismiss:hover { rotate:12deg; background:#8883; }
}
</style>
