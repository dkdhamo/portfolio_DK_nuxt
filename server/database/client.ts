import { createClient } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'
import * as schema from './schema'

let _db: ReturnType<typeof drizzle> | null = null

/**
 * One question to Turso. It normally answers within milliseconds. Without a limit, a silent connection would hold a page or the resume link for minutes.
 * When the connection breaks, the question is asked once more: Vercel puts the site to sleep between visits,
 * and the connection from before is often closed when it wakes up.
 */
export async function ask(question: Request, limit = 8000) {
  const signal = AbortSignal.timeout(limit), again = question.clone()
  try {
    const answer = await fetch(question, { signal })
    if (![502, 503, 504].includes(answer.status)) return answer
  } catch (error) { if (signal.aborted) throw error }
  await new Promise(resolve => setTimeout(resolve, 150))
  return fetch(again, { signal })
}

export function useDb() {
  if (_db) return _db

  const config = useRuntimeConfig()
  const client = createClient({
    url: config.tursoUrl as string,
    authToken: config.tursoToken as string,
    fetch: (question: Request) => ask(question),
  })

  _db = drizzle(client, { schema })
  return _db
}

/** After this a query answers with an error and no longer reaches the database module. */
export function closeDb() {
  _db?.$client.close()
}
