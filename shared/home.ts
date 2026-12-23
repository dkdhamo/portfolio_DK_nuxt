import { initialLayout, normalizeLayout, validLayout, type Layout } from './layout'
import { defaultStops, defaultWorld, stopKeys, validStops, validWorld } from './journey'
import { defaultTheme, emptyPages, themeProblems, validLinks, validPages, type SiteLink } from './site'
export const defaults = {
  "technologies": [
    "ASP.NET Core",
    "Elasticsearch",
    "React"
  ],
  "stories": [
    {
      "to": "/portfolio/azure-devops-mcp-server",
      "link": "Explore the Azure DevOps integration"
    },
    {
      "to": "/portfolio/rag-knowledge-assistant",
      "link": "Explore the knowledge assistant"
    }
  ],
  "expertise": [
    {
      "name": "Backend & search",
      "stack": "C#, ASP.NET Core, Elasticsearch, Redis"
    },
    {
      "name": "Applied AI",
      "stack": "Node.js, TypeScript, Model Context Protocol"
    },
    {
      "name": "Full-stack development",
      "stack": "React, Material UI, .NET, SQL Server"
    },
    {
      "name": "Retrieval & semantic search",
      "stack": "Embeddings, Pinecone, React, TypeScript"
    }
  ],
  "passages": [
    {
      "title": "Rollback",
      "question": "How do I undo a release?",
      "text": "To undo a release, redeploy the last stable version."
    },
    {
      "title": "Build status",
      "question": "Where can I check a build?",
      "text": "Check the build status in the pipeline run summary."
    },
    {
      "title": "Test failures",
      "question": "Why did a test fail?",
      "text": "When a test fails, compare its expected and actual results in the test log."
    }
  ],
  "builds": [
    {
      "state": "In progress",
      "answer": "Build 42 is still running. There’s no result yet."
    },
    {
      "state": "Completed · Failed",
      "answer": "Build 42 failed. The status alone doesn’t identify the cause."
    },
    {
      "state": "Completed · Succeeded",
      "answer": "Build 42 passed. This confirms the build succeeded, but doesn’t confirm deployment."
    }
  ],
  "stops": defaultStops,
  "world": defaultWorld,
  "theme": defaultTheme,
  "pages": emptyPages(),
  "links": [] as SiteLink[],
}

export type Seo = { title: string; description: string; image: string }
export type Homepage = typeof defaults & { layout: Layout; seo?: Seo }
export const defaultHome = (): Homepage => structuredClone({ ...defaults, layout: initialLayout() })

/** Reads any earlier revision and returns the current structure. Unknown fields are dropped. */
export function upgradeHome(saved: unknown): Homepage {
  const home = defaultHome()
  if (!saved || typeof saved !== 'object') return home
  const old = structuredClone(saved) as Record<string, any>
  if (Array.isArray(old.technologies)) home.technologies = old.technologies
  for (const key of collections) {
    if (!Array.isArray(old[key])) continue
    const fields = Object.keys(defaults[key][0]!)
    ;(home as any)[key] = old[key].map((row: Record<string, string>) => Object.fromEntries(fields.map(field => [field, row?.[field] ?? ''])))
  }
  if (old.seo) home.seo = old.seo
  home.layout = old.layout ? normalizeLayout(old.layout) : initialLayout(old)
  for (const key of stopKeys) home.stops[key] = { ...home.stops[key], ...old.stops?.[key] }
  home.world = { ...home.world, ...old.world }
  if (old.theme && !themeProblems(old.theme).length) home.theme = old.theme
  if (validPages(old.pages)) home.pages = old.pages
  if (validLinks(old.links, true)) home.links = old.links
  return home
}

function validSeo(seo: Homepage['seo']) {
  if (seo === undefined) return true
  return !!seo && Object.keys(seo).length === 3 &&
    typeof seo.title === 'string' && seo.title.length <= 80 &&
    typeof seo.description === 'string' && seo.description.length <= 180 &&
    typeof seo.image === 'string' && seo.image.length <= 256 &&
    (!seo.image || /^\/[\w/-]+\.(?:png|jpg|jpeg|webp)$/i.test(seo.image))
}
export const collections = ['stories', 'expertise', 'passages', 'builds'] as const

const areas = { stories: 'AI project links', expertise: 'Skills summary', passages: 'Sample documents', builds: 'Sample build records' }
/** Names the parts that stop a publish, in words the owner can act on. */
export function homeProblems(data: Homepage): string[] {
  const problems: string[] = []
  const blank = (v: unknown) => typeof v !== 'string' || !v.trim()
  if (data.technologies.some(blank)) problems.push('Introduction: a technology is empty.')
  if (Object.values(data.layout.copy).some(blank)) problems.push('Headings, buttons and site text: a field is empty.')
  if (!validSeo(data.seo)) problems.push('Homepage sharing: use an image path from this site ending in png, jpg or webp.')
  for (const key of stopKeys) {
    const { label, title, detail } = data.stops[key]
    if ([label, title, detail].some(blank)) problems.push(`Stop ${label.trim() || key}: name, heading and text are required.`)
  }
  if (!validWorld(data.world)) problems.push('Demo numbers: search must get faster (whole milliseconds) and coverage must go up (0 to 100).')
  problems.push(...themeProblems(data.theme).map(text => 'Colours: ' + text))
  if (!validLinks(data.links)) problems.push('Extra links: each one needs a name and a full https address.')
  for (const key of collections) for (const [i, row] of (data[key] as Record<string, string>[]).entries()) {
    if (Object.values(row).some(blank)) problems.push(`${areas[key]}, entry ${i + 1}: every field is required.`)
    else if (row.to && !/^\/(?:about|portfolio(?:\/[a-z0-9-]+)?)$/.test(row.to)) problems.push(`${areas[key]}, entry ${i + 1}: use /about, /portfolio or /portfolio/project-slug.`)
  }
  return problems.length || validHome(data) ? problems : ['Some content has the wrong shape. Reload the page and try again.']
}
export function validHome(value: unknown, incomplete = false): value is Homepage {
  if (!value || typeof value !== 'object') return false
  const data = value as Homepage
  const validText = (v: unknown, limit: number) =>
    typeof v === 'string' && (incomplete || v.trim().length > 0) && v.length <= limit
  if (!Array.isArray(data.technologies) ||
      data.technologies.length < 1 || data.technologies.length > 6 || !data.technologies.every(v => validText(v, 28))) return false
  if (!validLayout(data.layout, incomplete) || !validStops(data.stops, incomplete) || !validWorld(data.world)) return false
  if (themeProblems(data.theme).length || !validPages(data.pages) || !validLinks(data.links, incomplete)) return false
  if (!validSeo(data.seo) || Object.keys(data).some(key => key !== 'seo' && key !== 'layout' && !Object.hasOwn(defaults, key))) return false
  return collections.every(key => {
    const rows: Record<string, string>[] = data[key]
    const fields = Object.keys(defaults[key][0]!)
    return Array.isArray(rows) && (key === 'passages' ? rows.length === 3 : rows.length >= 1 && rows.length <= 9) && rows.every(row =>
      row && typeof row === 'object' && Object.keys(row).length === fields.length &&
      fields.every(field => validText(row[field], ['detail','description','answer','text'].includes(field) ? 450 : 120)) &&
      (!row.to || /^\/(?:about|portfolio(?:\/[a-z0-9-]+)?)$/.test(row.to))
    )
  })
}
