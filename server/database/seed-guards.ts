import type { LibSQLDatabase } from 'drizzle-orm/libsql'
import { personalInfo, highlights, skills, experience, projects } from './schema'

export function localSeedUrl(args: string[]) {
  if (args.length !== 1 || args[0] !== '--local') {
    throw new Error('Seeding is restricted to an empty local database. Use db:seed:local.')
  }
  // The seed command must never resolve a URL from dotenv or the parent process.
  return 'file:.data/local.db'
}

export async function assertEmptyContent(db: Pick<LibSQLDatabase, 'select'>) {
  for (const table of [personalInfo, highlights, skills, experience, projects]) {
    const row = await db.select({ id: table.id }).from(table).limit(1).get()
    if (row) throw new Error('Existing content found. Initialization cancelled.')
  }
}
