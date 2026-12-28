/** Runs admin actions and always reports the result, so no save can fail silently. */
export function useStudio() {
  const busy = ref(false)
  const message = ref('')
  const problems = ref<string[]>([])
  function report(list: string[], text = '') { problems.value = list; message.value = text }
  async function run(action: () => Promise<unknown>, done: string) {
    if (busy.value) return false
    busy.value = true
    report([])
    try {
      await action()
      message.value = done
      return true
    } catch (error) {
      report(explain(error))
      return false
    } finally { busy.value = false }
  }
  return { busy, message, problems, report, run }
}
export type Studio = ReturnType<typeof useStudio>

/** A problem found in the browser, in words for the admin. */
export class StudioError extends Error {}

function explain(error: unknown): string[] {
  if (error instanceof StudioError) return [error.message]
  const { statusCode, data } = error as { statusCode?: number; data?: { statusMessage?: string; data?: { problems?: string[] } } }
  const problems = data?.data?.problems
  if (Array.isArray(problems) && problems.length) return problems
  if (statusCode === 401) return ['You are signed out. Sign in again in another tab, then retry. Your edits are still here.']
  if (statusCode === 413) return ['The file is too large.']
  if (statusCode) return [(data?.statusMessage || 'The server could not save this') + '.']
  return ['No connection to the server. Your edits are still here.']
}
