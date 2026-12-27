/**
 * Text that a visitor typed before the scripts of this page arrived. Vue starts with empty fields and would drop it.
 * Call it in setup, while the page still shows what the server sent, and fill the fields in `onMounted`.
 */
export function useEarlyText<T extends string>(fields: Record<T, string>): Partial<Record<T, string>> {
  if (import.meta.server || !useNuxtApp().isHydrating) return {}
  const found: Partial<Record<T, string>> = {}
  for (const key in fields) {
    const text = document.querySelector<HTMLInputElement | HTMLTextAreaElement>(fields[key])?.value
    if (text) found[key] = text
  }
  return found
}
