import { createClient } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'
import * as schema from './schema'

let _db: ReturnType<typeof drizzle> | null = null

export function useDb() {
  if (_db) return _db

  const config = useRuntimeConfig()
  const client = createClient({
    url: config.tursoUrl as string,
    authToken: config.tursoToken as string,
  })

  _db = drizzle(client, { schema })
  return _db
}

/** After this a query answers with an error and no longer reaches the database module. */
export function closeDb() {
  _db?.$client.close()
}
