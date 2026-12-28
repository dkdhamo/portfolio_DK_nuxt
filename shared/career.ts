import { dayAt } from './time'

export type Job = { type: string; title?: string; company: string; year: string }

const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
/** "Aug 2023 – May 2025" begins in August 2023. The result counts months, or is 0 without a year. */
function begins(period: string) {
  const [, month = '', year] = /(?:([a-z]{3})[a-z]*\.?\s+)?((?:19|20)\d{2})/i.exec(period) ?? []
  return year ? Number(year) * 12 + Math.max(0, months.indexOf(month.toLowerCase())) : 0
}
/** Whole years from the first job until `day` (like 2026-12-28), for "3+ years". 0 when the dates do not tell. */
export function yearsWorked(entries: Job[], day = dayAt(new Date())) {
  const starts = entries.filter(entry => entry.type === 'work').map(entry => begins(entry.year)).filter(Boolean)
  const [year = 0, month = 1] = day.split('-').map(Number)
  return starts.length ? Math.max(0, Math.floor((year * 12 + month - 1 - Math.min(...starts)) / 12)) : 0
}

/** "TransPerfect, Chennai" is TransPerfect. */
export const companyOf = (place: string) => place.split(/[,—–]/)[0]!.trim()
/** The names on the career steps of the homepage, newest first: the jobs, and the degree below them. */
export const careerSteps = (entries: Job[]) => [
  ...entries.filter(entry => entry.type === 'work').map(entry => companyOf(entry.company) || entry.title || ''),
  ...entries.some(entry => entry.type === 'education') ? ['Degree'] : [],
]
export const currentJob = (entries: Job[]) => entries.find(entry => entry.type === 'work' && /present|today|now|current/i.test(entry.year))

/** The employer behind a project, but only when the work history names it too. Other clients stay private. */
export function employerOf(client: string | null | undefined, entries: Job[]) {
  const name = companyOf(client ?? '')
  return name && entries.some(entry => entry.type === 'work' && companyOf(entry.company).toLowerCase() === name.toLowerCase()) ? name : ''
}
/** "Professional work at TransPerfect" */
export const workedOn = (context: string, employer?: string) => employer ? `${context} at ${employer}` : context

/** Splits a job description into its opening and a list, by its line breaks or else by its sentences. */
export function jobPoints(text: string) {
  const lines = text.split(/\r?\n/).map(line => line.replace(/^\s*[-•*]\s+/, '').trim()).filter(Boolean)
  let parts = lines
  if (lines.length < 2) {
    // "ASP.NET" and "Node.js" have no space after the dot, so they stay whole.
    const bits = text.trim().split(/([.!?])\s+(?=[A-Z])/)
    parts = bits.flatMap((bit, i) => i % 2 ? [] : [bit + (bits[i + 1] ?? '')])
  }
  return parts.length > 2 ? { lead: parts[0]!, points: parts.slice(1) } : { lead: text.trim(), points: [] }
}
