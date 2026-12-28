export const moduleNames = {
  terminal: 'Screen', server: 'Server', store: 'Database', pages: 'Documents', index: 'Search index', basket: 'Basket',
  chart: 'Test results', people: 'People', queue: 'Event queue', kit: 'Interface parts',
}
export type Module = keyof typeof moduleNames
export interface Stage {
  label: string
  model: Module
  detail: string
}
export interface Walkthrough {
  example: string
  consideration: string
  trace: { stage: number; event: string }[]
  question: string
  stages: [Stage, Stage, Stage]
}

// Simplified teaching examples. No credentials, live calls or employer data.
export const walkthroughs: Record<string, Walkthrough> = {
  'azure-devops-mcp-server': {
    example: 'Build 42',
    consideration: 'A completed build can still have failed. Keeping status and result separate prevents the assistant from reporting a false success.',
    trace: [
      { stage: 0, event: 'Ask about build 42' },
      { stage: 1, event: 'Request build 42 by ID' },
      { stage: 2, event: 'Completed · Failed' },
      { stage: 1, event: 'Return the recorded result' },
      { stage: 0, event: 'Build 42 failed. The status alone does not explain why.' },
    ],
    question: 'Where does a build answer come from?',
    stages: [
      { label: 'Assistant', model: 'terminal', detail: 'Ask “Did build 42 pass?” The assistant turns the question into a request for a specific build.' },
      { label: 'MCP server', model: 'server', detail: 'The TypeScript server connects a tool call to the Azure DevOps REST API. This keeps the API details out of the conversation.' },
      { label: 'DevOps API', model: 'store', detail: 'The build record distinguishes completion from success. The assistant can report a result only when the record contains one.' },
    ],
  },
  'rag-knowledge-assistant': {
    example: 'Rollback guide',
    consideration: 'Searching by meaning can find more useful passages, but a similar passage can still be irrelevant. The answer depends on the evidence retrieved.',
    trace: [
      { stage: 0, event: 'How do I undo a release?' },
      { stage: 1, event: 'Look for passages about rollback' },
      { stage: 2, event: 'Use the guide as context' },
      { stage: 2, event: 'Stream the answer in React' },
    ],
    question: 'How can a search find a passage without an exact match?',
    stages: [
      { label: 'Documents', model: 'pages', detail: 'Imagine a guide that describes a “rollback”. A reader might instead ask how to “undo a release”.' },
      { label: 'Retrieval', model: 'index', detail: 'Embeddings represent meaning as vectors. Pinecone finds passages close to the question even when the wording differs.' },
      { label: 'Answer', model: 'terminal', detail: 'The retrieved text supplies context for generation. React displays the response as it streams. The quality of the selected passage matters.' },
    ],
  },
  'java-ee-to-spring-boot-migration': {
    example: 'Product lookup',
    consideration: 'An API separates the view from SQL access. It also creates a contract that the client and service must both understand.',
    trace: [
      { stage: 0, event: 'Open product 42' },
      { stage: 1, event: 'Request a product by ID' },
      { stage: 2, event: 'Read the matching row' },
      { stage: 1, event: 'Return the product fields' },
      { stage: 0, event: 'Render a product card' },
    ],
    question: 'What changes when a page becomes an API client?',
    stages: [
      { label: 'React', model: 'terminal', detail: 'In this learning exercise I separated the view from the server. React requests data and decides how to display it.' },
      { label: 'Spring Boot', model: 'server', detail: 'Moving request handling into Spring Boot gave me a place to define what the client sends and what the service returns.' },
      { label: 'SQL', model: 'store', detail: 'The service handles database access. The browser only needs the API response, so it can render the view without knowing the table layout.' },
    ],
  },
  'load-test-analysis-agent': {
    example: 'Slow search',
    consideration: 'Read-only access means the agent cannot repair what it finds. It also means a wrong conclusion costs a few minutes of reading, not an outage. An engineer decides what happens next.',
    trace: [
      { stage: 0, event: 'Searches took three times as long' },
      { stage: 1, event: 'When did it start? 02:10' },
      { stage: 1, event: 'Metrics: a memory limit at 02:09' },
      { stage: 1, event: 'Logs: that worker restarted twice' },
      { stage: 2, event: 'Likely cause: the worker ran out of memory' },
    ],
    question: 'How does a failed test become a likely cause?',
    stages: [
      { label: 'Load test', model: 'chart', detail: 'A nightly k6 test measures how long common actions take. A result that is slower than usual starts the investigation.' },
      { label: 'Agent', model: 'terminal', detail: 'The agent reads test results, metrics and logs through a tool server, and compares the times. Agreement between sources matters more than any single one.' },
      { label: 'Report', model: 'pages', detail: 'The report names the likely cause and shows the evidence next to it, so a reader can check the reasoning.' },
    ],
  },
  'document-search-and-event-workers': {
    example: 'Failing event',
    consideration: 'Keeping events in order limits how much can run at the same time. Separate streams give each partition its own order, so one slow partition does not hold up the others.',
    trace: [
      { stage: 0, event: 'Two events arrive' },
      { stage: 1, event: 'The first one is processed' },
      { stage: 2, event: 'Its document can be searched' },
      { stage: 1, event: 'The second one keeps failing' },
      { stage: 0, event: 'It moves to a dead-letter queue. The rest continue' },
    ],
    question: 'What happens when one event keeps failing?',
    stages: [
      { label: 'Events', model: 'queue', detail: 'Kafka holds each event until a worker confirms it. A worker that stops can continue from the last confirmed event.' },
      { label: 'Workers', model: 'server', detail: 'Akka.NET Streams runs a stream for each partition, with a shared limit on concurrent work. Redis records which events are waiting, in progress or done.' },
      { label: 'Search', model: 'index', detail: 'Elasticsearch stores the text. Very large documents are split into linked parts, and very large searches into chunks of values.' },
    ],
  },
  'online-exam-platform': {
    example: 'One answer',
    consideration: 'A load test only shows what it was told to simulate. Testing with twice the expected number of people leaves room for the ways real people differ from a script.',
    trace: [
      { stage: 0, event: 'Everyone opens the exam together' },
      { stage: 1, event: 'A candidate chooses an answer' },
      { stage: 2, event: 'The answer is stored' },
      { stage: 0, event: 'The candidate moves to the next question' },
    ],
    question: 'What happens when 2,000 people start together?',
    stages: [
      { label: 'Candidates', model: 'people', detail: 'Everyone in a live exam starts at the same time, so the busiest moment comes first.' },
      { label: 'Exam', model: 'server', detail: 'The platform shows multiple-choice questions and receives the answers. It held 2,000 people in a live exam and 4,000 simulated users in a load test.' },
      { label: 'Answers', model: 'store', detail: 'In this example each choice is stored before the next question. A candidate who reconnects should find their answers again.' },
    ],
  },
  'material-ui-component-library': {
    example: 'Button fix',
    consideration: 'One shared package means a fix is made once. It also means a careless change reaches every application, so versions let each one choose when to update.',
    trace: [
      { stage: 0, event: 'Fix the button once' },
      { stage: 1, event: 'Publish a new version' },
      { stage: 2, event: 'Each application updates when it is ready' },
    ],
    question: 'How does one fix reach three applications?',
    stages: [
      { label: 'Components', model: 'kit', detail: 'More than 30 components share one theme for colours, spacing and type. Larger ones are built from smaller parts.' },
      { label: 'Package', model: 'store', detail: 'The library is a private npm package. A version number tells each application what it is getting.' },
      { label: 'Applications', model: 'terminal', detail: 'Three applications install the package. Each keeps its version until its team chooses the next one.' },
    ],
  },
  'ar-vr-foundation-website': {
    example: 'Experiment gallery',
    consideration: 'A shared layout keeps the collection consistent. An experiment with unusual media still needs enough room to explain its controls.',
    trace: [
      { stage: 0, event: 'Browse experiments' },
      { stage: 1, event: 'Open a virtual lab' },
      { stage: 2, event: 'Fit the activity to the screen' },
    ],
    question: 'How can one layout support a growing collection?',
    stages: [
      { label: 'Gallery', model: 'index', detail: 'Students and teachers browse a collection of experiments. A consistent entry point makes the experiments easier to compare.' },
      { label: 'Experiment', model: 'pages', detail: 'Reusable React layouts separate the experiment content from the structure shared across pages.' },
      { label: 'Screen', model: 'terminal', detail: 'The layout adapts to the available screen width. The same experiment stays accessible from a phone or a desktop.' },
    ],
  },
  'multi-vendor-ecommerce': {
    example: 'Two sellers',
    consideration: 'The customer needs one checkout while each seller needs only their own items. Routing is where those two views of an order diverge.',
    trace: [
      { stage: 0, event: 'Notebook + pen' },
      { stage: 1, event: 'One customer checkout' },
      { stage: 2, event: 'Notebook to seller A · Pen to seller B' },
    ],
    question: 'How does one basket reach different sellers?',
    stages: [
      { label: 'Basket', model: 'basket', detail: 'Imagine a customer buying a notebook from one seller and a pen from another. The customer sees one basket.' },
      { label: 'Checkout', model: 'server', detail: 'I connected checkout and shipping to the storefront and configured routing for the items in an order.' },
      { label: 'Sellers', model: 'pages', detail: 'The vendor dashboards separate the work. In this example one seller handles the notebook and the other handles the pen.' },
    ],
  },
}

/** True while the parts of a project are the ones that its still picture shows. */
export const asDrawn = (slug: string, flow?: Walkthrough) =>
  !!flow && !!walkthroughs[slug]?.stages.every((stage, i) => stage.label === flow.stages[i]?.label && stage.model === flow.stages[i]?.model)

export function walkthrough(slug: string, presentation?: { flow?: Walkthrough | null; former?: string[] } | null) {
  if (presentation?.flow !== undefined) return presentation.flow ?? undefined
  const name = [slug, ...(presentation?.former ?? [])].find(name => Object.hasOwn(walkthroughs, name))
  return name ? walkthroughs[name] : undefined
}
