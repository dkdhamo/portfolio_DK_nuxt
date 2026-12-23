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
.toast-stack { position: fixed; bottom: 24px; right: 24px; z-index: 99; display: grid; gap: 10px; max-width: min(380px, calc(100% - 24px)); pointer-events: none; }
.toast-item { pointer-events: auto; display: flex; align-items: center; gap: 12px; padding: 13px 18px; border-radius: 10px; background: #fbf9f5; color: #14201e; font-weight: 550; box-shadow: 0 6px 24px #0008; }
.toast-item .toast-icon { font-weight: 700; color: #14623f; } .toast-item.error .toast-icon { color: #b3261e; }
@media (max-width: 960px) { .toast-stack { bottom: calc(96px + env(safe-area-inset-bottom)); right: 12px; } }
@media (prefers-reduced-motion: no-preference) { .toast-enter-active, .toast-leave-active { transition: opacity .25s, translate .25s; } .toast-enter-from, .toast-leave-to { opacity: 0; translate: 0 12px; } }
.toast-dismiss { flex:none; color:inherit; background:transparent; border:none; border-radius:8px; width:44px; min-height:44px; font-size:1.4rem; margin:-7px; cursor:pointer; }
.toast-dismiss:focus-visible { outline:2px solid currentColor; }
@media(prefers-reduced-motion:no-preference) {
  .toast-dismiss { transition:rotate .25s, background .2s; }
  .toast-dismiss:hover { rotate:12deg; background:#8883; }
}
</style>
