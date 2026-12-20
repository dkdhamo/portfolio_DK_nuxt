<template>
  <footer class="site-footer open-sans-font">
    <div class="site-footer__inner">
      <SiteBlocks group="footer">
        <template #identity>
          <span class="site-footer__identity">
            {{ copy.identity }} <span class="site-footer__alias">{{ copy.alias }}</span>
          </span>
        </template>
        <template #copyright>
          <span class="site-footer__copy">&copy; {{ year }} {{ copy.copyright }}</span>
        </template>
      </SiteBlocks>

    </div>
  </footer>
</template>

<script setup lang="ts">
const { copy } = useSiteLayout()
// Computed once per render rather than tracked reactively — the footer
// doesn't need to update itself as the year ticks over mid-visit.
const year = new Date().getFullYear()
</script>
