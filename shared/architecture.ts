export type Module = 'terminal' | 'server' | 'store' | 'pages' | 'index' | 'basket'
export interface Stage {
  label: string
  model: Module
  detail: string
}
export interface Walkthrough {
  question: string
  stages: [Stage, Stage, Stage]
}

// Simplified teaching examples. No credentials, live calls or employer data.
export const walkthroughs: Record<string, Walkthrough> = {
  'azure-devops-mcp-server': {
    question: 'Where does a build answer come from?',
    stages: [
      { label: 'Assistant', model: 'terminal', detail: 'Ask “Did build 42 pass?” The assistant turns the question into a request for a specific build.' },
      { label: 'MCP server', model: 'server', detail: 'The TypeScript server connects a tool call to the Azure DevOps REST API. This keeps the API details out of the conversation.' },
      { label: 'DevOps API', model: 'store', detail: 'The build record distinguishes completion from success. The assistant can report a result only when the record contains one.' },
    ],
  },
  'rag-knowledge-assistant': {
    question: 'How can a search find a passage without an exact match?',
    stages: [
      { label: 'Documents', model: 'pages', detail: 'Imagine a guide that describes a “rollback”. A reader might instead ask how to “undo a release”.' },
      { label: 'Retrieval', model: 'index', detail: 'Embeddings represent meaning as vectors. Pinecone finds passages close to the question even when the wording differs.' },
      { label: 'Answer', model: 'terminal', detail: 'The retrieved text supplies context for generation. React displays the response as it streams. The quality of the selected passage matters.' },
    ],
  },
  'java-ee-to-spring-boot-migration': {
    question: 'What changes when a page becomes an API client?',
    stages: [
      { label: 'React', model: 'terminal', detail: 'In this learning exercise I separated the view from the server. React requests data and decides how to display it.' },
      { label: 'Spring Boot', model: 'server', detail: 'Moving request handling into Spring Boot gave me a place to define what the client sends and what the service returns.' },
      { label: 'SQL', model: 'store', detail: 'The service handles database access. The browser only needs the API response, so it can render the view without knowing the table layout.' },
    ],
  },
  'ar-vr-foundation-website': {
    question: 'How can one layout support a growing collection?',
    stages: [
      { label: 'Gallery', model: 'index', detail: 'Students and teachers browse a collection of experiments. A consistent entry point makes the experiments easier to compare.' },
      { label: 'Experiment', model: 'pages', detail: 'Reusable React layouts separate the experiment content from the structure shared across pages.' },
      { label: 'Screen', model: 'terminal', detail: 'The layout adapts to the available screen width. The same experiment stays accessible from a phone or a desktop.' },
    ],
  },
  'multi-vendor-ecommerce': {
    question: 'How does one basket reach different sellers?',
    stages: [
      { label: 'Basket', model: 'basket', detail: 'Imagine a customer buying a notebook from one seller and a pen from another. The customer sees one basket.' },
      { label: 'Checkout', model: 'server', detail: 'I connected checkout and shipping to the storefront and configured routing for the items in an order.' },
      { label: 'Sellers', model: 'pages', detail: 'The vendor dashboards separate the work. In this example one seller handles the notebook and the other handles the pen.' },
    ],
  },
}

export function walkthrough(slug: string) {
  return Object.hasOwn(walkthroughs, slug) ? walkthroughs[slug] : undefined
}
