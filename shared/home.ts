import { validLayout, type Layout } from './layout'
export const defaults = {
  "sections": [
    "Impact",
    "Applied AI",
    "Background"
  ],
  "hidden": [] as string[],
  "technologies": [
    "ASP.NET Core",
    "Elasticsearch",
    "React"
  ],
  "impact": [
    {
      "area": "Event processing",
      "title": "Improved recovery for event workers",
      "detail": "When processing stops, a worker needs a clear way to resume. I led a migration that gave the team more control over pausing, resuming and recovering event workers."
    },
    {
      "area": "Diagnostics",
      "title": "Connected logs and tests in one AI tool",
      "detail": "A slower test tells you something changed. To help developers investigate why, I built a read-only assistant that brings test results, logs and metrics into one conversation."
    },
    {
      "area": "Search",
      "title": "Enabled larger Elasticsearch queries",
      "detail": "A query limit blocked searches across large sets of values. I fixed the Elasticsearch query so users could submit the entire set in one production request."
    }
  ],
  "stories": [
    {
      "context": "Professional work",
      "title": "Azure DevOps assistant",
      "description": "I built a Model Context Protocol (MCP) server in TypeScript so developers can ask an assistant about a build without leaving their workflow.",
      "to": "/portfolio/azure-devops-mcp-server",
      "link": "Explore the Azure DevOps integration"
    },
    {
      "context": "Academic project",
      "title": "Document search with RAG",
      "description": "I used retrieval-augmented generation (RAG) to answer questions from technical documents. Pinecone finds relevant passages and a React interface streams the answer.",
      "to": "/portfolio/rag-knowledge-assistant",
      "link": "Explore the knowledge assistant"
    }
  ],
  "expertise": [
    {
      "name": "Backend & search",
      "stack": "C#, ASP.NET Core, Elasticsearch, Redis",
      "link": "Search in production",
      "to": "role:Software Engineer"
    },
    {
      "name": "Applied AI",
      "stack": "Node.js, TypeScript, Model Context Protocol",
      "link": "Azure DevOps MCP server",
      "to": "/portfolio/azure-devops-mcp-server"
    },
    {
      "name": "Full-stack development",
      "stack": "React, Material UI, .NET, SQL Server",
      "link": "Shared UI components",
      "to": "role:Full Stack Engineer"
    },
    {
      "name": "Retrieval & semantic search",
      "stack": "Embeddings, Pinecone, React, TypeScript",
      "link": "Academic RAG assistant",
      "to": "/portfolio/rag-knowledge-assistant"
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
  ]
}

export type Homepage = typeof defaults & { layout?: Layout; seo?: { title: string; description: string; image: string } }

function validSeo(seo: Homepage['seo']) {
  if (seo === undefined) return true
  return !!seo && Object.keys(seo).length === 3 &&
    typeof seo.title === 'string' && seo.title.length <= 80 &&
    typeof seo.description === 'string' && seo.description.length <= 180 &&
    typeof seo.image === 'string' && seo.image.length <= 256 &&
    (!seo.image || /^\/[\w/-]+\.(?:png|jpg|jpeg|webp)$/i.test(seo.image))
}
export const collections = ['impact', 'stories', 'expertise', 'passages', 'builds'] as const

export function validHome(value: unknown, incomplete = false): value is Homepage {
  if (!value || typeof value !== 'object') return false
  const data = value as Homepage
  const validText = (v: unknown, limit: number) =>
    typeof v === 'string' && (incomplete || v.trim().length > 0) && v.length <= limit
  const sections = (items: unknown): items is string[] =>
    Array.isArray(items) && new Set(items).size === items.length &&
    items.every(item => defaults.sections.includes(item))
  if (!sections(data.sections) || data.sections.length !== defaults.sections.length ||
      !sections(data.hidden) || !Array.isArray(data.technologies) ||
      data.technologies.length < 1 || data.technologies.length > 6 || !data.technologies.every(v => validText(v, 28))) return false
  if (data.layout !== undefined && !validLayout(data.layout, incomplete)) return false
  if (!validSeo(data.seo) || Object.keys(data).some(key => key !== 'seo' && key !== 'layout' && !Object.hasOwn(defaults, key))) return false
  return collections.every(key => {
    const rows: Record<string, string>[] = data[key]
    const fields = Object.keys(defaults[key][0]!)
    return Array.isArray(rows) && (key === 'passages' ? rows.length === 3 : rows.length >= 1 && rows.length <= 9) && rows.every(row =>
      row && typeof row === 'object' && Object.keys(row).length === fields.length &&
      fields.every(field => validText(row[field], ['detail','description','answer','text'].includes(field) ? 450 : 120)) &&
      (!row.to || /^\/(?:about|portfolio(?:\/[a-z0-9-]+)?)$/.test(row.to) ||
        (key === 'expertise' && /^role:[^<>]+$/.test(row.to)))
    )
  })
}
