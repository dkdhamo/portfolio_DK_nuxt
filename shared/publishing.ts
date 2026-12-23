import type { Walkthrough } from './architecture'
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
}

export const emptyPresentation = (): Presentation => ({ title: '', description: '', image: '', alt: '' })
export function bounded(v: unknown, limit: number, required = false): v is string {
  return typeof v === 'string' && v.length <= limit && (!required || !!v.trim())
}
export function webLink(value: unknown, local = false) {
  if (value === '' || value == null) return true
  if (!bounded(value, 1500) || /[\s\\<>]/.test(value)) return false
  if (local && /^\/(?!\/)/.test(value)) return !value.includes('..') && !/%(?:2f|5c|2e)/i.test(value)
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password
  } catch { return false }
}
export function validFlow(flow: Walkthrough) {
  if (!flow || !bounded(flow.example,80,true) || !bounded(flow.question,180,true) ||
    !bounded(flow.consideration,500,true) || !Array.isArray(flow.stages) || flow.stages.length !== 3 ||
    !Array.isArray(flow.trace) || flow.trace.length < 3 || flow.trace.length > 12) return false
  const models = ['terminal','server','store','pages','index','basket']
  return flow.stages.every(s => s && bounded(s.label,32,true) && bounded(s.detail,500,true) && models.includes(s.model)) &&
    new Set(flow.stages.map(s => s.label)).size === 3 &&
    flow.trace.every(t => t && [0,1,2].includes(t.stage) && bounded(t.event,160,true)) &&
    flow.trace[0]?.stage === 0 && new Set(flow.trace.map(t => t.stage)).size === 3
}

export function validPresentation(input: Presentation): boolean {
  return !!input && bounded(input.title,90) && bounded(input.description,200) &&
    bounded(input.alt,160) && bounded(input.image,500) && webLink(input.image,true) &&
    (!input.image || !!input.alt.trim()) &&
    (input.flow == null || validFlow(input.flow)) &&
    bounded(input.category ?? '',24) && bounded(input.context ?? '',32) && (!input.model || Object.hasOwn(modelNames,input.model))
}
export function validProject(p: Record<string,unknown>) {
  return !!p && bounded(p.title,150,true) && bounded(p.slug ?? '',90) && /[a-z0-9]/i.test(String(p.slug || p.title)) && bounded(p.projectType,90,true) &&
    ['client','tools','year','summary','problem','approach','outcome'].every(key => bounded(p[key] ?? '',5000)) &&
    [p.previewUrl,p.repoUrl,p.thumbnailUrl].every(value => webLink(value,true)) &&
    Array.isArray(p.images) && p.images.length <= 30 && p.images.every(url => webLink(url,true) && !!url) &&
    typeof p.active === 'boolean' && Number.isSafeInteger(p.sortOrder) &&
    (!p.presentation || validPresentation(p.presentation as Presentation))
}

export function validEntry(kind: 'experience' | 'skills' | 'highlights', data: Record<string, unknown>) {
  if (!data || !Number.isSafeInteger(data.sortOrder ?? 0)) return false
  if (kind === 'skills') return bounded(data.name,100,true) && bounded(data.category ?? 'Other',100)
  if (kind === 'highlights') return bounded(data.value,100,true) && bounded(data.label,160,true)
  return bounded(data.title,180,true) && bounded(data.company ?? '',180) && bounded(data.year ?? '',80) &&
    bounded(data.description ?? '',5000) && ['work','education','certification'].includes(String(data.type ?? 'work'))
}

export function validProfile(data: Record<string,unknown>) {
  const limits: Record<string,number> = {
    firstName:80, lastName:80, title:180, bio:5000, currentRole:300, focus:500,
    city:150, phone:60, email:254, contactEmail:254,
    profileImageUrl:500, cvUrl:500, linkedinUrl:500, githubUrl:500,
  }
  return !!data && Object.entries(data).every(([key,v]) =>
    Object.hasOwn(limits,key) && bounded(v,limits[key]!) &&
    (!key.endsWith('Url') || webLink(v,key === 'profileImageUrl' || key === 'cvUrl')) &&
    (!['email','contactEmail'].includes(key) || !v || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)))
}
