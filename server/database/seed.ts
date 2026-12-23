import { createClient } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'
import { personalInfo, highlights, skills, experience, projects } from './schema'
import { localSeedUrl, assertEmptyContent } from './seed-guards'

const client = createClient({ url: localSeedUrl(process.argv.slice(2)) })
const database = drizzle(client)

async function insertSamples(db: Pick<typeof database, 'insert'>) {
  const info = {
    firstName: 'Dhamodhara',
    lastName: 'Kannan',
    title: 'Full Stack Engineer, .NET & Node, React & TypeScript',
    bio: 'Full-stack engineer with more than three years of product work. My depth is in the back end: event processing with Kafka, search with Elasticsearch, data in MongoDB and APIs in ASP.NET Core. I also build the React screens on top, and read-only AI agents that help engineers find out why something failed.',
    currentRole: 'Software Engineer at TransPerfect, Chennai',
    focus: 'The parts behind the search box: event workers, search and APIs in .NET, with React on top and AI tools for the people who build them.',
    city: 'Chennai, India',
    phone: '+91 9361490359',
    email: 'dhamodhara.kannan.a@gmail.com',
    // Self-hosted rather than the tiiny.site link the site used before, so the
    // CV button does not depend on a third-party host staying up.
    cvUrl: '/assets/resume/DK_resume_fullstack.pdf',
    profileImageUrl: '/img/blog/edited_pp.jpg',
    contactEmail: 'dhamodhara.kannan.a@gmail.com',
    linkedinUrl: 'https://www.linkedin.com/in/dhamodharakannan',
    githubUrl: 'https://github.com/dkdhamo',
  }

  await db.insert(personalInfo).values({ id: 1, ...info })

  // Impact metrics, not vanity counts.
  await db.insert(highlights).values([
    { value: '2 million values', label: 'In one grouped search that used to stop at 4,096', sortOrder: 1 },
    { value: '2,000 people', label: 'Online at once in a live exam, and 4,000 in a load test', sortOrder: 2 },
    { value: '80 MB+', label: 'Of text from a single document made searchable by storing it in linked parts', sortOrder: 3 },
    { value: '30+ components', label: 'In a Material UI library used by three applications', sortOrder: 4 },
  ])

  await db.insert(skills).values([
    { name: 'C# / .NET', category: 'Backend', sortOrder: 1 },
    { name: 'ASP.NET Core', category: 'Backend', sortOrder: 2 },
    { name: 'Node.js', category: 'Backend', sortOrder: 3 },
    { name: 'Java / Spring Boot (learning)', category: 'Backend', sortOrder: 4 },
    { name: 'REST API design', category: 'Backend', sortOrder: 5 },
    { name: 'Apache Kafka', category: 'Backend', sortOrder: 6 },
    { name: 'Akka.NET Streams', category: 'Backend', sortOrder: 7 },

    { name: 'React', category: 'Frontend', sortOrder: 8 },
    { name: 'TypeScript', category: 'Frontend', sortOrder: 9 },
    { name: 'Next.js', category: 'Frontend', sortOrder: 10 },
    { name: 'Angular', category: 'Frontend', sortOrder: 11 },
    { name: 'Redux Toolkit', category: 'Frontend', sortOrder: 12 },
    { name: 'React Query', category: 'Frontend', sortOrder: 13 },
    { name: 'Material UI', category: 'Frontend', sortOrder: 14 },
    { name: 'Accessibility (a11y)', category: 'Frontend', sortOrder: 15 },
    { name: 'Zustand', category: 'Frontend', sortOrder: 15 },

    { name: 'SQL Server with EF Core', category: 'Data', sortOrder: 16 },
    { name: 'MongoDB', category: 'Data', sortOrder: 17 },
    { name: 'Elasticsearch', category: 'Data', sortOrder: 18 },
    { name: 'Redis', category: 'Data', sortOrder: 19 },
    { name: 'Pinecone', category: 'Data', sortOrder: 20 },

    { name: 'Docker', category: 'Platform & Practices', sortOrder: 21 },
    { name: 'Kubernetes', category: 'Platform & Practices', sortOrder: 21 },
    { name: 'Azure DevOps', category: 'Platform & Practices', sortOrder: 22 },
    { name: 'AWS (Lambda, S3)', category: 'Platform & Practices', sortOrder: 23 },
    { name: 'Grafana', category: 'Platform & Practices', sortOrder: 24 },
    { name: 'k6 load testing', category: 'Platform & Practices', sortOrder: 25 },
    { name: 'Jest / Playwright', category: 'Platform & Practices', sortOrder: 26 },
    { name: 'Agile / Scrum', category: 'Platform & Practices', sortOrder: 27 },

    { name: 'Model Context Protocol', category: 'AI Engineering', sortOrder: 28 },
    { name: 'Agentic AI / tool calling', category: 'AI Engineering', sortOrder: 29 },
    { name: 'RAG & embeddings', category: 'AI Engineering', sortOrder: 30 },
    { name: 'Claude Code and LLM APIs', category: 'AI Engineering', sortOrder: 31 },
  ])

  await db.insert(experience).values([
    {
      year: 'May 2025 – Present',
      title: 'Software Engineer',
      company: 'TransPerfect, Chennai',
      description: 'Back-end and full-stack work on a document review product, in C# and ASP.NET Core with Kafka, Elasticsearch, MongoDB and Redis, plus React and some Angular. Led the move of its event workers to Akka.NET Streams, so a worker can pause, resume and retry, and an event that keeps failing goes to a dead-letter queue. Took one grouped search from a limit of 4,096 values to about 2 million, and made documents with more than 80 MB of text searchable. Traced repeated Kubernetes restarts to a memory limit set below real use. Built a read-only AI agent that explains failed nightly load tests from their logs, metrics and results.',
      type: 'work',
      sortOrder: 1,
    },
    {
      year: 'Aug 2023 – May 2025',
      title: 'Full Stack Engineer',
      company: 'Codingmart Technologies, Coimbatore',
      description: 'Client product work with React and TypeScript, and Node.js or ASP.NET Core with SQL Server behind it. Built an online exam platform that held 2,000 people at once in a live hiring exam and 4,000 simulated users in a load test. Built a library of more than 30 Material UI components, published as a private package and used by three applications. Also delivered map views, dashboards and applications shared by several client organisations.',
      type: 'work',
      sortOrder: 2,
    },
    {
      year: 'May 2020 – May 2024',
      title: 'B.E. Computer Science and Engineering',
      company: 'Sri Krishna College of Technology, Coimbatore',
      description: '',
      type: 'education',
      sortOrder: 3,
    },
  ])

  await db.insert(projects).values([
    {
      slug: 'azure-devops-mcp-server',
      title: 'Azure DevOps MCP Server',
      projectType: 'Developer Tooling',
      client: 'TransPerfect, internal developer tooling',
      tools: 'TypeScript, Node.js, Model Context Protocol, Azure DevOps REST API, PowerShell',
      year: '2025',
      summary: 'A tool server that lets an AI assistant answer questions about builds, releases and work items. My team adapted Microsoft’s open-source server to an on-premises installation, and I fixed how it signs in.',
      problem: 'Checking a build, finding a work item or collecting the context of a pull request takes several screens in Azure DevOps. Each check is small, but it interrupts the work you were doing. Microsoft’s open-source server gives an assistant tools for this, but it did not work with an on-premises installation as it was.',
      approach: 'My team started from Microsoft’s TypeScript server and adapted it. My part was the sign-in: the on-premises server rejected the token because it expected a different authentication format, so I changed how the token is sent. Each operation is a tool with a name, typed arguments and a description, which lets the assistant choose the right one. I then used the same protocol to write a separate Node.js server of my own, which gives an agent read access to logs, metrics and load test results.',
      outcome: 'I use it every day to ask about builds and work items without leaving the editor. What I learned from it went into the server behind my load test agent.',
      previewUrl: '',
      repoUrl: '',
      thumbnailUrl: '/img/projects/cover-mcp-server.svg',
      images: JSON.stringify([]),
      sortOrder: 2,
      active: true,
    },
    {
      slug: 'rag-knowledge-assistant',
      title: 'AI-Powered Knowledge Assistant',
      projectType: 'AI / ML',
      client: 'Academic and personal project',
      tools: 'React, TypeScript, Zustand, Python, Pinecone, LangGraph, embeddings, LLM APIs',
      year: '2025',
      summary: 'A chat assistant that answers questions from more than 1,200 technical documents and shows the source of each answer.',
      problem: 'A large body of technical documentation is only useful if you can find the one paragraph you need. Keyword search misses anything phrased differently, and asking a general model straight out produces confident answers that are not grounded in the actual documents.',
      approach: 'I built the ingestion first: split the documents into passages, turn each passage into a vector and store it in Pinecone. Retrieval is hybrid. It combines dense vectors, which match meaning, with sparse vectors, which match exact words. LangGraph controls the steps from question to answer, and the model receives the retrieved passages with their sources. The React and TypeScript front end shows the answer as it streams, with separate states for loading, partial, failed and empty results, because a streamed answer can stop halfway.',
      outcome: 'It searches more than 1,200 documents and finds passages in about 400 ms, and each answer links to the passages it used.',
      previewUrl: '',
      repoUrl: '',
      thumbnailUrl: '/img/projects/cover-rag-assistant.svg',
      images: JSON.stringify([]),
      sortOrder: 1,
      active: true,
    },
    {
      slug: 'java-ee-to-spring-boot-migration',
      title: 'Java EE to Spring Boot Migration',
      projectType: 'Platform',
      client: 'Learning exercise',
      tools: 'Java, Spring Boot, React, TypeScript, SQL Server, Docker',
      year: '2024–2025',
      summary: 'A learning exercise: take an application built with JSP, Servlets and JDBC, and rebuild it as a Spring Boot API with a React front end.',
      problem: 'I wanted to understand how an older Java web application is put together, and what it takes to modernise one. In the JSP version, page templates, business rules and database access sit close together, which makes each part hard to change or test alone.',
      approach: 'I separated the application into layers. Spring Boot handles requests and business rules, and SQL Server access moved out of the page templates into its own layer. React and TypeScript screens replace the JSP pages one at a time and call the new API, so old and new pages can exist side by side during the change. Docker gives the parts the same environment on every machine.',
      outcome: 'The exercise taught me where the seams in an older application are, and why moving one page at a time carries less risk than replacing everything at once. My professional back-end work is in C# and Node.js.',
      previewUrl: '',
      repoUrl: '',
      thumbnailUrl: '/img/projects/cover-springboot-migration.svg',
      images: JSON.stringify([]),
      sortOrder: 5,
      active: true,
    },
    {
      slug: 'ar-vr-foundation-website',
      title: 'AR-VR Foundation Website',
      projectType: 'Website',
      client: 'La Fondation Dassault Systèmes',
      tools: 'React, JavaScript, responsive CSS',
      year: '2023',
      summary: 'A public site for a Dassault Systèmes education programme, presenting VR learning experiments to students and teachers.',
      problem: 'The programme needed a public home that could explain VR-based learning to a non-technical audience — students, teachers, and programme partners — and present a growing set of experiments without a redesign each time one was added.',
      approach: 'Built as a React single-page application with a component structure that treats each experiment as content rather than a bespoke page, so new ones drop into the existing gallery and detail patterns. Layout is responsive from phone through desktop, since a good share of the audience arrives on a school device.',
      outcome: 'Live and in use as the programme’s public face. Adding an experiment is a content change, not a front-end task.',
      previewUrl: 'https://la-fondation-dassault-systemes.vercel.app/',
      repoUrl: '',
      thumbnailUrl: '/img/Screenshot (667)-cropped.png',
      images: JSON.stringify(['/img/Screenshot (667)-cropped.png']),
      sortOrder: 3,
      active: true,
    },
    {
      slug: 'multi-vendor-ecommerce',
      title: 'Multi-vendor E-commerce Platform',
      projectType: 'E-commerce',
      client: 'Ammu Collection LLC',
      tools: 'WooCommerce, WordPress, PHP, payment gateway integration',
      year: '2023',
      summary: 'A multi-vendor storefront where independent sellers manage their own catalogue, orders, and payouts.',
      problem: 'The client wanted to sell across multiple independent vendors rather than a single catalogue, which means per-vendor product management, order routing, and payout splitting — none of which a default store gives you.',
      approach: 'Built on WooCommerce with multi-vendor extensions, configured so each seller gets a scoped dashboard over their own products and orders. Set up the payment gateway, shipping rules, and order routing so a single customer basket resolves to the right vendor, and adapted the storefront theme for the catalogue and checkout flow.',
      outcome: 'Running in production as a live storefront with multiple sellers onboarded and managing their own listings.',
      previewUrl: 'https://desisinusa.net/',
      repoUrl: '',
      thumbnailUrl: '/img/Screenshot (671)-cropped.png',
      images: JSON.stringify(['/img/Screenshot (671)-cropped.png', '/img/Screenshot (668)-cropped.png']),
      sortOrder: 4,
      active: true,
    },
  ])
}

async function seed() {
  await database.transaction(async (tx) => {
    await assertEmptyContent(tx)
    await insertSamples(tx)
  })
  console.log('Local database initialized.')
}

seed().catch(() => {
  console.error('Local initialization refused or failed. Check for existing content and verify the schema.')
  process.exitCode = 1
}).finally(() => client.close())
