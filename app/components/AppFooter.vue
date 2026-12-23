<template>
  <footer class="site-footer">
    <SiteBlocks group="footer">
      <template #identity><p><b>{{ copy.identity }}</b> {{ copy.alias }}</p></template>
      <template #copyright><p>&copy; {{ year }} {{ copy.copyright }}</p></template>
    </SiteBlocks>
  </footer>
</template>

<script setup lang="ts">
const { copy } = useSiteLayout()
const year = new Date().getFullYear()
</script>

<style scoped>
.site-footer { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px 24px; padding: 24px max(var(--gutter), (100% - 1440px) / 2 + var(--gutter)); font-size: .9375rem; color: #c3cdc9; border-top: 1px solid #ffffff1c; }
p { margin: 0; }
b { color: var(--paper); font-weight: 600; }
</style>
