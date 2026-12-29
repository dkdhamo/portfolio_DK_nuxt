<template>
  <main class="login" :style="{ '--brand': theme.accent, '--page': theme.background }">
    <div class="door">
      <svg width="78" height="52" viewBox="0 0 48 32" aria-hidden="true">
        <path fill="currentColor" fill-rule="evenodd" :d="mark.letters" /><path fill="var(--brand)" :d="mark.stroke" />
      </svg>
      <h1>DK Studio</h1>
      <p>Sign in to edit the portfolio.</p>
      <p v-if="route.query.error" class="refused" role="alert">{{ route.query.error === 'account' ? 'That GitHub account has no access. Only the portfolio owner can sign in.' : 'GitHub sign-in did not finish. Please try again.' }}</p>
      <a href="/auth/github" class="button"><i class="fa fa-github" aria-hidden="true"></i> Sign in with GitHub</a>
      <a href="/">Back to the site</a>
    </div>
  </main>
</template>

<script setup lang="ts">
import { defaultHome, type Homepage } from '#shared/home'
import { mark } from '#shared/mark'

definePageMeta({ layout: false })
useHead({ title: 'Sign in · DK Studio' })

const route = useRoute()
const { loggedIn } = useUserSession()
if (loggedIn.value) await navigateTo('/admin')

const { data: published } = await useFetch<Homepage>('/api/content/home', { key: 'published-home' })
const theme = computed(() => (published.value ?? defaultHome()).theme)
</script>

<style scoped>
.login { min-height: 100svh; display: grid; place-items: center; padding: 24px; background: var(--page); color: #fbf9f5; font-family: system-ui, sans-serif; }
.door { width: min(100%, 360px); display: grid; justify-items: center; gap: 14px; text-align: center; }
h1 { margin: 10px 0 0; font-size: 1.9rem; font-weight: 700; letter-spacing: -.02em; }
p { margin: 0; color: #d9ded9; }
.refused { padding: 11px 15px; border-radius: 9px; background: #fce9e7; color: #832620; }
a { display: inline-flex; align-items: center; min-height: 44px; color: inherit; text-decoration: underline; text-underline-offset: 4px; }
.button { gap: 10px; min-height: 52px; margin-top: 12px; padding: 0 26px; border-radius: 9px; background: var(--brand); color: #1a0f07; font-weight: 650; text-decoration: none; }
.button .fa { font-size: 1.3rem; }
.button:hover { background: linear-gradient(#ffffff38 0 0) var(--brand); }
a:focus-visible { outline: 3px solid var(--brand); outline-offset: 4px; border-radius: 6px; }
</style>
