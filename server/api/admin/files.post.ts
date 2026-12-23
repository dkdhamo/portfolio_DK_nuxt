import { useDb } from '../../database/client'
import { files } from '../../database/schema'
import { bounded, pdfProblem, resumeLimit } from '../../../shared/publishing'

export default defineEventHandler(async event => {
  await requireAdmin(event)
  const input = await readJson(event, 4_300_000) as { name?: unknown; data?: unknown } | null
  if (!input || !bounded(input.name, 100, true) || !bounded(input.data, 4_250_000, true)) throw createError({ statusCode: 400, statusMessage: 'Choose a PDF up to 3 MB' })
  const bytes = Buffer.from(input.data, 'base64')
  const problem = pdfProblem(bytes, resumeLimit)
  if (problem) throw createError({ statusCode: 400, statusMessage: 'This file cannot be used', data: { problems: [problem] } })
  // The name becomes the download name, so it keeps only plain characters.
  const name = input.name.replace(/\.pdf$/i, '').replace(/[^\w .-]+/g, '-').trim().slice(0, 80) || 'resume'
  try {
    const [row] = await useDb().insert(files).values({ name: name + '.pdf', bytes, size: bytes.length, created: Date.now() }).returning({ id: files.id })
    return row
  } catch (error) { explainMissing(error) }
})
