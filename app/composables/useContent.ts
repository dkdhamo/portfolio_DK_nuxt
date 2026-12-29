import type { NuxtApp } from '#app'

/**
 * Options for one piece of content, for example the profile.
 * - On the server the header, the page and the footer share one answer, instead of asking the database three times.
 * - In the browser a piece stays for the whole visit. When the connection fails, the page shows what was here before.
 */
export function piece(key: string) {
  const { payload } = useNuxtApp(), error = useError().value
  // After one failed answer the page cannot be complete, and the page that says so does not ask again either.
  const hopeless = error ? (error.statusCode ?? 500) >= 500 : import.meta.server && Object.values(payload._errors).some(Boolean)
  return {
    key,
    dedupe: 'defer' as const,
    // On the server the database client repeats a lost question itself.
    retry: import.meta.server ? 0 : 1,
    immediate: !hopeless,
    default: (() => payload.data[key]) as () => undefined,
    getCachedData: (name: string, app: NuxtApp, { cause }: { cause: string }) =>
      import.meta.server || app.isHydrating ? app.payload.data[name] : cause === 'initial' ? app.static.data[name] : undefined,
  }
}

/**
 * Every public page calls this when its content should be there. The layout has asked for the settings and the profile already.
 * If something is missing, the visitor gets a clear message with "Try again" instead of empty lists.
 * The error status also makes Vercel keep the complete page from before, so a bad moment of the database is never stored.
 */
export function needs(...keys: string[]) {
  const { data } = useNuxtApp().payload
  if (['published-home', 'personal', ...keys].some(key => data[key] === undefined)) throw createError({ statusCode: 503, statusMessage: 'Temporarily unavailable', fatal: true })
}
