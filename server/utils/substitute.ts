import { setResponseHeader, type H3Event } from 'h3'

/** The answer of the database, or nothing while it cannot answer. The visitor then gets a substitute, for example the included resume. */
export const orSubstitute = <T>(event: H3Event, answer: Promise<T>) => answer.catch(() => {
  event.context.substitute = true
  return undefined
})
/** Caches keep the real answer, but never a substitute. Otherwise it would stay after the database is back. */
export const cacheReal = (event: H3Event, rule: string) => setResponseHeader(event, 'Cache-Control', event.context.substitute ? 'no-store' : rule)
