import { initialLayout, normalizeLayout, validLayout, type Layout } from './layout'
import { defaultStops, defaultWorld, mostPeople, stopKeys, validStops, validWorld } from './journey'
import { validScenes, type SceneChoice } from './scenes'
import { defaultTheme, emptyPages, themeProblems, validLinks, validPages, type SiteLink } from './site'
export const defaults = {
  "technologies": [
    "ASP.NET Core",
    "Kafka",
    "Elasticsearch",
    "React"
  ],
  "stories": [
    {
      "to": "/portfolio/azure-devops-mcp-server",
      "link": "Azure DevOps integration"
    },
    {
      "to": "/portfolio/rag-knowledge-assistant",
      "link": "Knowledge assistant"
    }
  ],
  "expertise": [
    {
      "name": "Backend & search",
      "stack": "C#, ASP.NET Core, Elasticsearch, MongoDB, Redis"
    },
    {
      "name": "Event processing",
      "stack": "Kafka, Akka.NET Streams"
    },
    {
      "name": "Applied AI",
      "stack": "Claude Code, Model Context Protocol, Node.js"
    },
    {
      "name": "Front end",
      "stack": "React, TypeScript, Material UI"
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
  "findings": [
    {
      "source": "Test results",
      "text": "Searches took three times as long as last night, starting at 02:10."
    },
    {
      "source": "Metrics",
      "text": "One worker reached its memory limit at 02:09."
    },
    {
      "source": "Logs",
      "text": "That worker restarted twice between 02:09 and 02:14."
    },
    {
      "source": "Likely cause",
      "text": "The worker ran out of memory, and searches waited while it restarted."
    }
  ],
  "stops": defaultStops,
  "world": defaultWorld,
  "theme": defaultTheme,
  "pages": emptyPages(),
  "links": [] as SiteLink[],
  "scenes": [] as SceneChoice[],
}

export type Seo = { title: string; description: string; image: string }
export type Homepage = typeof defaults & { layout: Layout; seo?: Seo }
export const defaultHome = (): Homepage => structuredClone({ ...defaults, layout: initialLayout() })

/** Defaults from before the stops were rebuilt. A saved copy that was never edited takes the new default. */
const former = {
  technologies: 'ASP.NET Core|Elasticsearch|React',
  stories: 'Explore the Azure DevOps integration|Explore the knowledge assistant',
  expertise: 'C#, ASP.NET Core, Elasticsearch, Redis|Node.js, TypeScript, Model Context Protocol|React, Material UI, .NET, SQL Server|Embeddings, Pinecone, React, TypeScript',
}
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
  if (home.technologies.join('|') === former.technologies) home.technologies = defaultHome().technologies
  if (home.stories.map(item => item.link).join('|') === former.stories) home.stories = defaultHome().stories
  if (home.expertise.map(item => item.stack).join('|') === former.expertise) home.expertise = defaultHome().expertise
  if (old.seo) home.seo = old.seo
  home.layout = old.layout ? normalizeLayout(old.layout) : initialLayout(old)
  // The stops were rebuilt around new demonstrations, so older text would describe something else.
  const current = old.world && 'limit' in old.world
  if (current) for (const key of stopKeys) home.stops[key] = { ...home.stops[key], ...old.stops?.[key] }
  for (const key of Object.keys(home.world) as (keyof typeof home.world)[]) if (old.world && key in old.world) (home.world as any)[key] = old.world[key]
  if (old.theme && !themeProblems(old.theme).length) home.theme = old.theme
  if (validPages(old.pages)) home.pages = old.pages
  if (validLinks(old.links, true)) home.links = old.links
  if (validScenes(old.scenes)) home.scenes = old.scenes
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
/** Links, stops and scenes name projects by their web address. They follow a project that got a new one. */
export function followProjects(home: Homepage, names: Map<string, string>): Homepage {
  if (!names.size) return home
  const now = (slug: string) => names.get(slug) ?? slug
  return {
    ...home,
    stories: home.stories.map(story => ({ ...story, to: story.to.replace(/^\/portfolio\/([a-z0-9-]+)/, (_, slug) => '/portfolio/' + now(slug)) })),
    stops: Object.fromEntries(Object.entries(home.stops).map(([key, stop]) => [key, { ...stop, project: now(stop.project) }])) as Homepage['stops'],
    scenes: [...new Map(home.scenes.map(item => [now(item.project), { ...item, project: now(item.project) }])).values()],
  }
}

export const collections = ['stories', 'expertise', 'passages', 'builds', 'findings'] as const

const areas = { stories: 'AI project links', expertise: 'Skills summary', passages: 'Sample documents', builds: 'Sample build records', findings: 'Sample load test findings' }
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
  if (!validWorld(data.world)) problems.push(`Demo numbers: the largest search must be above the limit (at least 1,000), and the load test must be above the live exam (100 to ${mostPeople}).`)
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
  if (themeProblems(data.theme).length || !validPages(data.pages) || !validLinks(data.links, incomplete) || !validScenes(data.scenes)) return false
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
