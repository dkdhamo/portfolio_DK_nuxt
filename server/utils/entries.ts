import { and, asc, eq, sql } from 'drizzle-orm'
import { useDb } from '../database/client'
import { experience, hidden, highlights, personalInfo, skills } from '../database/schema'
import { entryProblems, type EntryKind } from '../../shared/publishing'

const tables = { skills, experience, highlights }
/** The three lists share an id and an order. Each list's own fields are checked by entryProblems. */
type Table = typeof skills

export function entryKind(raw: string | undefined): EntryKind {
  if (!raw || !Object.hasOwn(tables, raw)) throw createError({ statusCode: 404, statusMessage: 'Unknown list' })
  return raw as EntryKind
}
export const entryTable = (kind: EntryKind) => tables[kind] as unknown as Table

export const missingTable = (error: unknown) => /no such table/i.test(String((error as Error).cause ?? error))
/** Turns a missing table into an instruction the owner can follow. */
export function explainMissing(error: unknown): never {
  if (missingTable(error)) throw createError({ statusCode: 503, statusMessage: 'Run migrations/studio-library.sql on this database first' })
  throw error
}

export async function hiddenIds(kind: EntryKind) {
  try {
    const rows = await useDb().select({ entry: hidden.entry }).from(hidden).where(eq(hidden.kind, kind))
    return new Set(rows.map(row => row.entry))
  } catch (error) {
    // The site keeps working while the additive migration is pending.
    if (missingTable(error)) return new Set<number>()
    throw error
  }
}
export function allEntries<K extends EntryKind>(kind: K) {
  const table = entryTable(kind)
  return useDb().select().from(table).orderBy(asc(table.sortOrder), asc(table.id)) as unknown as Promise<(typeof tables)[K]['$inferSelect'][]>
}
/** What visitors may see. Hidden entries never leave the server. */
export async function publicEntries<K extends EntryKind>(kind: K) {
  const [rows, skip] = await Promise.all([allEntries(kind), hiddenIds(kind)])
  return rows.filter(row => !skip.has(row.id))
}

/** The profile as it is saved, with the results visitors may see. */
export async function fullProfile() {
  const [info, highlights] = await Promise.all([
    useDb().select().from(personalInfo).where(eq(personalInfo.id, 1)).get(),
    publicEntries('highlights'),
  ])
  return { info, highlights }
}

const columns = { skills: ['name', 'category'], highlights: ['value', 'label'], experience: ['year', 'title', 'company', 'description', 'type'] }
export function entryValues(kind: EntryKind, body: Record<string, unknown>) {
  const problems = entryProblems(kind, body)
  if (problems.length) throw createError({ statusCode: 400, statusMessage: 'Check the entry', data: { problems } })
  const fallback: Record<string, string> = { category: 'Other', type: 'work' }
  return Object.fromEntries(columns[kind].map(key => [key, String(body[key] ?? '').trim() || fallback[key] || ''])) as unknown as { name: string; category: string }
}
/** The place of a new entry: the career is a list with the newest first, the other lists grow at the end. */
export const placeOfNew = (kind: EntryKind) => kind === 'experience'
  ? sql<number>`(SELECT coalesce(min(sort_order), 1) - 1 FROM ${entryTable(kind)})`
  : sql<number>`(SELECT coalesce(max(sort_order), 0) + 1 FROM ${entryTable(kind)})`

export function entryIds(body: unknown) {
  const ids = (body as { ids?: unknown } | null)?.ids
  if (!Array.isArray(ids) || ids.length > 500 || !ids.every(id => Number.isSafeInteger(id) && id > 0) || new Set(ids).size !== ids.length)
    throw createError({ statusCode: 400, statusMessage: 'Invalid order' })
  return ids as number[]
}
/** Saves a complete new order. Refuses when somebody added or removed a row in the meantime. */
export async function saveOrder(table: Table, ids: number[]) {
  await useDb().transaction(async tx => {
    const current = await tx.select({ id: table.id }).from(table)
    if (current.length !== ids.length || current.some(row => !ids.includes(row.id)))
      throw createError({ statusCode: 409, statusMessage: 'This list changed. Reload the page and try again' })
    for (const [index, id] of ids.entries()) await tx.update(table).set({ sortOrder: index + 1 }).where(eq(table.id, id))
  })
}
export async function setHidden(kind: EntryKind, entry: number, hide: boolean) {
  const db = useDb()
  try {
    if (hide) await db.insert(hidden).values({ kind, entry }).onConflictDoNothing()
    else await db.delete(hidden).where(and(eq(hidden.kind, kind), eq(hidden.entry, entry)))
  } catch (error) { explainMissing(error) }
}
