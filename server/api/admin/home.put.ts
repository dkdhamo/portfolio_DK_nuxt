import { useDb } from '../../database/client'
import { homepageVersions as versions } from '../../database/schema'
import { homeProblems, validHome } from '../../../shared/home'
import { sql } from 'drizzle-orm'

export default defineEventHandler(async event => {
  const user = await requireAdmin(event)
  const body = await readBody(event)
  if (!Number.isSafeInteger(body?.revision) || body.revision < 0 || !body.content || typeof body.content !== 'object') {
    throw createError({ statusCode: 400, statusMessage: 'Invalid homepage content' })
  }
  if (!validHome(body.content)) {
    let problems: string[] = []
    try { problems = homeProblems(body.content) } catch { /* the shape itself is wrong */ }
    throw createError({ statusCode: 400, statusMessage: 'Some fields need attention', data: { problems } })
  }
  // Atomic compare-and-append prevents two editors overwriting one another.
  const db = useDb()
  const rows = await db.all(sql`INSERT INTO ${versions} (revision, content, author, published)
    SELECT ${body.revision + 1}, ${JSON.stringify(body.content)}, ${user.login}, ${Date.now()}
    WHERE (SELECT coalesce(max(revision), 0) FROM ${versions}) = ${body.revision}
    RETURNING revision`)
  if (!rows.length) throw createError({ statusCode: 409, statusMessage: 'A newer revision exists' })
  return { revision: body.revision + 1 }
})
