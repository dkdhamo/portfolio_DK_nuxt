import { moduleNames, type Walkthrough } from './architecture'
import { modelNames, type ProjectModel } from './projectMeta'

export interface Presentation {
  title: string
  description: string
  image: string
  alt: string
  flow?: Walkthrough | null
  /** Optional. Empty values fall back to sensible defaults for the project. */
  category?: string
  context?: string
  model?: ProjectModel | ''
  /** Earlier web address names. The server keeps this list, and old links lead to the current one. */
  former?: string[]
}

export const emptyPresentation = (): Presentation => ({ title: '', description: '', image: '', alt: '' })
export function bounded(v: unknown, limit: number, required = false): v is string {
  return typeof v === 'string' && v.length <= limit && (!required || !!v.trim())
}
export function webLink(value: unknown, local = false) {
  if (value === '' || value == null) return true
  // Pictures on this site may have spaces in their names. Nothing else may contain any.
  if (!bounded(value, 1500) || /[^\S ]|[\\<>]/.test(value)) return false
  if (local && /^\/(?!\/)/.test(value)) return value === value.trim() && !value.includes('..') && !/%(?:2f|5c|2e)/i.test(value)
  if (value.includes(' ')) return false
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password
  } catch { return false }
}
export function validFlow(flow: Walkthrough) {
  if (!flow || !bounded(flow.example,80,true) || !bounded(flow.question,180,true) ||
    !bounded(flow.consideration,500,true) || !Array.isArray(flow.stages) || flow.stages.length !== 3 ||
    !Array.isArray(flow.trace) || flow.trace.length < 3 || flow.trace.length > 12) return false
  const models = Object.keys(moduleNames)
  return flow.stages.every(s => s && bounded(s.label,32,true) && bounded(s.detail,500,true) && models.includes(s.model)) &&
    new Set(flow.stages.map(s => s.label)).size === 3 &&
    flow.trace.every(t => t && [0,1,2].includes(t.stage) && bounded(t.event,160,true)) &&
    flow.trace[0]?.stage === 0 && new Set(flow.trace.map(t => t.stage)).size === 3
}

type Rule = [ok: boolean, problem: string]
const failed = (rules: Rule[]) => rules.filter(([ok]) => !ok).map(([, problem]) => problem)

export function presentationProblems(input: Presentation): string[] {
  if (!input || typeof input !== 'object') return ['The search and 3D settings are missing.']
  return failed([
    [bounded(input.title,90), 'Search title: use up to 90 characters.'],
    [bounded(input.description,200), 'Search description: use up to 200 characters.'],
    [bounded(input.image,500) && webLink(input.image,true), 'Share image: use an image from the library or a full https address.'],
    [bounded(input.alt,160) && (!input.image || !!input.alt.trim()), 'Share image: describe the image in up to 160 characters.'],
    [input.flow == null || validFlow(input.flow), 'Walkthrough: fill in every field, give each stage its own name, start with stage one and use all three stages.'],
    [bounded(input.category ?? '',24), 'Category: use up to 24 characters.'],
    [bounded(input.context ?? '',32), 'Type of work: use up to 32 characters.'],
    [!input.model || Object.hasOwn(modelNames,input.model), '3D model: choose one from the list.'],
  ])
}
export const validPresentation = (input: Presentation) => !presentationProblems(input).length

export function projectProblems(p: Record<string,unknown>): string[] {
  if (!p || typeof p !== 'object') return ['The project is empty.']
  const link = (key: string, name: string): Rule => [webLink(p[key],true), name + ': use a full https address, or a path on this site that starts with /.']
  const text = (key: string, name: string): Rule => [bounded(p[key] ?? '',5000), name + ': use up to 5,000 characters.']
  return [...failed([
    [bounded(p.title,150,true), 'Title: enter 1 to 150 characters.'],
    [bounded(p.slug ?? '',90) && (!bounded(p.title,150,true) || /[a-z0-9]/i.test(String(p.slug || p.title))), 'Web address name: use letters, numbers and dashes, up to 90 characters.'],
    [bounded(p.projectType,90,true), 'Project type: enter 1 to 90 characters.'],
    text('client','Client'), text('tools','Tools'), text('year','Year'), text('summary','Summary'),
    text('problem','Problem'), text('approach','Approach'), text('outcome','Outcome'),
    link('previewUrl','Live link'), link('repoUrl','Repository link'), link('thumbnailUrl','Cover image'),
    [Array.isArray(p.images) && p.images.length <= 30 && p.images.every(url => webLink(url,true) && !!url), 'Gallery: use up to 30 images from the library or full https addresses.'],
    [typeof p.active === 'boolean', 'Visibility: choose visible or hidden.'],
    [p.sortOrder === undefined || Number.isSafeInteger(p.sortOrder), 'Order: use a whole number.'],
  ]), ...(p.presentation ? presentationProblems(p.presentation as Presentation) : [])]
}
export const validProject = (p: Record<string,unknown>) => !projectProblems(p).length

export type EntryKind = 'experience' | 'skills' | 'highlights'
export function entryProblems(kind: EntryKind, data: Record<string, unknown>): string[] {
  if (!data || typeof data !== 'object') return ['The entry is empty.']
  const order: Rule = [Number.isSafeInteger(data.sortOrder ?? 0), 'Order: use a whole number.']
  if (kind === 'skills') return failed([order,
    [bounded(data.name,100,true), 'Skill: enter 1 to 100 characters.'],
    [bounded(data.category ?? 'Other',100), 'Group: use up to 100 characters.'],
  ])
  if (kind === 'highlights') return failed([order,
    [bounded(data.value,100,true), 'Value: enter 1 to 100 characters.'],
    [bounded(data.label,160,true), 'Description: enter 1 to 160 characters.'],
  ])
  return failed([order,
    [bounded(data.title,180,true), 'Title: enter 1 to 180 characters.'],
    [bounded(data.company ?? '',180), 'Company or school: use up to 180 characters.'],
    [bounded(data.year ?? '',80), 'Dates: use up to 80 characters.'],
    [bounded(data.description ?? '',5000), 'Description: use up to 5,000 characters.'],
    [['work','education','certification'].includes(String(data.type ?? 'work')), 'Type: choose work, education or certification.'],
  ])
}
export const validEntry = (kind: EntryKind, data: Record<string, unknown>) => !entryProblems(kind, data).length

const profile: Record<string, [limit: number, name: string]> = {
  firstName:[80,'First name'], lastName:[80,'Last name'], title:[180,'Role'], bio:[5000,'Bio'], currentRole:[300,'Current role'], focus:[500,'Focus'],
  city:[150,'City'], phone:[60,'Phone'], email:[254,'Email'], contactEmail:[254,'Contact email'],
  profileImageUrl:[500,'Portrait'], cvUrl:[500,'Resume link'], linkedinUrl:[500,'LinkedIn'], githubUrl:[500,'GitHub'],
}
export function profileProblems(data: Record<string,unknown>): string[] {
  if (!data || typeof data !== 'object') return ['The profile is empty.']
  return Object.entries(data).flatMap(([key,v]) => {
    const rule = Object.hasOwn(profile,key) ? profile[key] : undefined
    if (!rule) return ['Unknown field: ' + key.slice(0,40)]
    const [limit, name] = rule
    if (!bounded(v,limit)) return [`${name}: use up to ${limit} characters.`]
    const local = key === 'profileImageUrl' || key === 'cvUrl'
    if (key.endsWith('Url') && !webLink(v,local)) return [name + (local ? ': use a file from this site or a full https address.' : ': use a full https address.')]
    if (['email','contactEmail'].includes(key) && v && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) return [name + ': enter an address like name@example.com.']
    return []
  })
}
export const validProfile = (data: Record<string,unknown>) => !profileProblems(data).length

/** A PDF the site may serve: right signature, no scripts or program launches in readable parts. */
export function pdfProblem(bytes: Uint8Array, limit: number): string {
  if (!bytes.length || bytes.length > limit) return `Choose a PDF up to ${limit / 1048576} MB.`
  const text = new TextDecoder('latin1').decode(bytes)
  if (!text.startsWith('%PDF-') || !text.slice(-2048).includes('%%EOF')) return 'This file is not a complete PDF.'
  if (/\/(?:JavaScript|JS|Launch|EmbeddedFile)\b/.test(text)) return 'This PDF contains scripts or attachments. Export a plain copy and try again.'
  return ''
}
export const resumeLimit = 3 * 1048576
