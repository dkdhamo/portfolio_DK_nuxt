import { desc } from 'drizzle-orm'
import { useDb } from '../../database/client'
import { files } from '../../database/schema'

/** `ready` is false until migrations/studio-library.sql has run. */
export default defineEventHandler(async event => {
  await requireAdmin(event)
  try {
    return { ready: true, files: await useDb().select({ id: files.id, name: files.name, size: files.size, created: files.created }).from(files).orderBy(desc(files.id)) }
  } catch (error) {
    if (missingTable(error)) return { ready: false, files: [] }
    throw error
  }
})
