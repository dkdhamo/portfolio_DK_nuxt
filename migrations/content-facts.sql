-- REVIEW BEFORE RUNNING. Brings the live text in line with the confirmed work history.
-- Nothing in the app runs this file. Take a backup first (turso db shell <name> .dump > backup.sql).
-- Every UPDATE names the wording it replaces, so text you have edited since then stays as it is.
-- You can also make each change by hand in the admin.
BEGIN;

-- 1. Introduction (About page and share data)
UPDATE personal_info SET bio = 'Full-stack engineer with more than three years of product work. My depth is in the back end: event processing with Kafka, search with Elasticsearch, data in MongoDB and APIs in ASP.NET Core. I also build the React screens on top, and read-only AI agents that help engineers find out why something failed.'
 WHERE id = 1 AND bio = 'Full-stack engineer with 2+ years building product software across .NET and Node on the back end and React with TypeScript on the front. I take features from requirements through schema and API design, UI, tests, and production support — and I have been building agentic AI tooling alongside the product work.';
UPDATE personal_info SET focus = 'The parts behind the search box: event workers, search and APIs in .NET, with React on top and AI tools for the people who build them.'
 WHERE id = 1 AND focus = 'Most useful on API-heavy products where the service and the interface are the same problem: ASP.NET Core and Node services, React front ends, and the testing and CI work that keeps them shippable.';

-- 2. Highlights
UPDATE highlights SET value = '2 million values', label = 'In one grouped search that used to stop at 4,096'
 WHERE value = '40% → 85%' AND label = 'Test coverage on a high-traffic enterprise product, via Jest and Playwright suites';
UPDATE highlights SET value = '2,000 people', label = 'Online at once in a live exam, and 4,000 in a load test'
 WHERE value = '850ms → <200ms' AND label = 'Search response time, using Elasticsearch with Redis caching';
UPDATE highlights SET value = '80 MB+', label = 'Of text from a single document made searchable by storing it in linked parts'
 WHERE value = '~40% faster' AND label = 'Initial page load, after profiling then code-splitting and lazy loading';
UPDATE highlights SET value = '30+ components', label = 'In a Material UI library used by three applications'
 WHERE value = '30+ components' AND label = 'Shared Material UI design system adopted across three client applications';

-- 3. Work history
UPDATE experience SET description = 'Back-end and full-stack work on a document review product, in C# and ASP.NET Core with Kafka, Elasticsearch, MongoDB and Redis, plus React and some Angular. Led the move of its event workers to Akka.NET Streams, so a worker can pause, resume and retry, and an event that keeps failing goes to a dead-letter queue. Took one grouped search from a limit of 4,096 values to about 2 million, and made documents with more than 80 MB of text searchable. Traced repeated Kubernetes restarts to a memory limit set below real use. Built a read-only AI agent that explains failed nightly load tests from their logs, metrics and results.'
 WHERE company LIKE 'TransPerfect%' AND description = 'Full-stack work on a high-traffic enterprise product: C# / ASP.NET Core and Node services with REST APIs over MongoDB, and React front ends consuming them. Practise test-first development, taking coverage from 40% to 85% with Jest and Playwright. Cut initial page load by roughly 40% through profiling, code-splitting, and lazy loading, and search from ~850ms to under 200ms with Elasticsearch and Redis caching. Built an internal MCP server that exposes Azure DevOps to AI developer tooling. Deploy through Azure DevOps CI/CD and take part in code review and architecture discussions.';
UPDATE experience SET description = 'Client product work with React and TypeScript, and Node.js or ASP.NET Core with SQL Server behind it. Built an online exam platform that held 2,000 people at once in a live hiring exam and 4,000 simulated users in a load test. Built a library of more than 30 Material UI components, published as a private package and used by three applications. Also delivered map views, dashboards and applications shared by several client organisations.'
 WHERE company LIKE 'Codingmart%' AND description = 'Migrated a legacy Java EE application (JSP, Servlets, JSTL, JDBC) to Spring Boot and React, owning both back end and front end. Rebuilt services on Spring Boot, Spring Security, and Spring Data JPA/Hibernate, exposing REST and JAX-RS endpoints, and tuned SQL Server queries, stored procedures, and triggers. Also delivered .NET/C# and MERN work, and built a 30+ component Material UI library shared across three client applications.';

-- 4. Skills
UPDATE skills SET name = 'Java / Spring Boot (learning)'
 WHERE 1 = 1 AND name = 'Java / Spring Boot';
UPDATE skills SET name = 'SQL Server with EF Core'
 WHERE 1 = 1 AND name = 'SQL Server (T-SQL)';
UPDATE skills SET name = 'Azure DevOps'
 WHERE 1 = 1 AND name = 'Azure DevOps CI/CD';
UPDATE skills SET name = 'AWS (Lambda, S3)'
 WHERE 1 = 1 AND name = 'AWS (EC2, S3)';
UPDATE skills SET name = 'Akka.NET Streams'
 WHERE 1 = 1 AND name = 'Entity Framework Core';
UPDATE skills SET name = 'Apache Kafka'
 WHERE 1 = 1 AND name = 'Spring Data JPA / Hibernate';
UPDATE skills SET name = 'k6 load testing'
 WHERE 1 = 1 AND name = 'TDD';
UPDATE skills SET name = 'Claude Code and LLM APIs'
 WHERE 1 = 1 AND name = 'LLM APIs';
INSERT INTO skills (name, category, sort_order)
 SELECT 'Zustand', 'Frontend', 15 WHERE NOT EXISTS (SELECT 1 FROM skills WHERE name = 'Zustand');
INSERT INTO skills (name, category, sort_order)
 SELECT 'Kubernetes', 'Platform & Practices', 21 WHERE NOT EXISTS (SELECT 1 FROM skills WHERE name = 'Kubernetes');

-- 5. Project texts
UPDATE projects SET client = 'TransPerfect, internal developer tooling'
 WHERE slug = 'azure-devops-mcp-server' AND client = 'TransPerfect — internal developer platform';
UPDATE projects SET summary = 'A tool server that lets an AI assistant answer questions about builds, releases and work items. My team adapted Microsoft’s open-source server to an on-premises installation, and I fixed how it signs in.'
 WHERE slug = 'azure-devops-mcp-server' AND summary = 'An MCP server that exposes Azure DevOps as structured tools, so an LLM can carry out routine developer workflows through tool calling instead of a human clicking through the portal.';
UPDATE projects SET problem = 'Checking a build, finding a work item or collecting the context of a pull request takes several screens in Azure DevOps. Each check is small, but it interrupts the work you were doing. Microsoft’s open-source server gives an assistant tools for this, but it did not work with an on-premises installation as it was.'
 WHERE slug = 'azure-devops-mcp-server' AND problem = 'A lot of day-to-day engineering time went into Azure DevOps chores — checking build and release state, moving work items, pulling pull request context, setting up environments. Each one is small, but they interrupt whatever you were actually doing, and the Azure DevOps UI makes you navigate several screens for answers that are one API call away.';
UPDATE projects SET approach = 'My team started from Microsoft’s TypeScript server and adapted it. My part was the sign-in: the on-premises server rejected the token because it expected a different authentication format, so I changed how the token is sent. Each operation is a tool with a name, typed arguments and a description, which lets the assistant choose the right one. I then used the same protocol to write a separate Node.js server of my own, which gives an agent read access to logs, metrics and load test results.'
 WHERE slug = 'azure-devops-mcp-server' AND approach = 'I built a Model Context Protocol server in TypeScript and Node.js that wraps the Azure DevOps REST API. Rather than exposing raw endpoints, each operation is published as a tool with an explicit schema — a clear name, typed arguments, and a description an LLM can reason about — so the model picks the right call and gets a validated payload back. Auth and scoping happen server-side, so the model never handles tokens, and destructive operations are deliberately kept out of the tool surface. PowerShell scripting handles the Windows-side environment setup steps that sit outside the REST API.';
UPDATE projects SET outcome = 'I use it every day to ask about builds and work items without leaving the editor. What I learned from it went into the server behind my load test agent.'
 WHERE slug = 'azure-devops-mcp-server' AND outcome = 'Now a daily-use internal tool — routine Azure DevOps work runs through the assistant rather than the portal, and adding a new automated workflow means defining one tool instead of writing a bespoke script. It also became the reference implementation for how we expose internal systems to agentic tooling.';
UPDATE projects SET client = 'Academic and personal project'
 WHERE slug = 'rag-knowledge-assistant' AND client = 'Personal project';
UPDATE projects SET tools = 'React, TypeScript, Zustand, Python, Pinecone, LangGraph, embeddings, LLM APIs'
 WHERE slug = 'rag-knowledge-assistant' AND tools = 'React, TypeScript, Zustand, Pinecone, embeddings, semantic search, LLM APIs';
UPDATE projects SET summary = 'A chat assistant that answers questions from more than 1,200 technical documents and shows the source of each answer.'
 WHERE slug = 'rag-knowledge-assistant' AND summary = 'A retrieval-augmented chat assistant over 1,200+ technical documents, with streamed answers, source citations, and a relevance-feedback loop.';
UPDATE projects SET approach = 'I built the ingestion first: split the documents into passages, turn each passage into a vector and store it in Pinecone. Retrieval is hybrid. It combines dense vectors, which match meaning, with sparse vectors, which match exact words. LangGraph controls the steps from question to answer, and the model receives the retrieved passages with their sources. The React and TypeScript front end shows the answer as it streams, with separate states for loading, partial, failed and empty results, because a streamed answer can stop halfway.'
 WHERE slug = 'rag-knowledge-assistant' AND approach = 'I built the ingestion side first: chunk the corpus, embed it, and index it in Pinecone so retrieval runs on semantic similarity rather than keyword overlap. The answer path retrieves the relevant chunks, grounds the model on them, and returns citations alongside the response so a reader can check the source. The front end is React and TypeScript with Zustand for state and streaming responses over SSE — which means treating loading, partial, error, and empty states as first-class, since a streamed answer can fail halfway through. A relevance-feedback loop captures which retrievals were actually useful, and the whole thing sits behind a REST API so it can be embedded in other applications.';
UPDATE projects SET outcome = 'It searches more than 1,200 documents and finds passages in about 400 ms, and each answer links to the passages it used.'
 WHERE slug = 'rag-knowledge-assistant' AND outcome = 'Retrieval over the 1,200+ document corpus returns in under 400ms, and prompt engineering evaluated against a fixed question set cut hallucinated answers by roughly a third against the ungrounded baseline.';
UPDATE projects SET client = 'Learning exercise'
 WHERE slug = 'java-ee-to-spring-boot-migration' AND client = 'Codingmart Technologies — client application';
UPDATE projects SET tools = 'Java, Spring Boot, React, TypeScript, SQL Server, Docker'
 WHERE slug = 'java-ee-to-spring-boot-migration' AND tools = 'Spring Boot, Spring MVC, Spring Security, Spring Data JPA, Hibernate, React, TypeScript, SQL Server, Docker';
UPDATE projects SET summary = 'A learning exercise: take an application built with JSP, Servlets and JDBC, and rebuild it as a Spring Boot API with a React front end.'
 WHERE slug = 'java-ee-to-spring-boot-migration' AND summary = 'Moved a legacy Java EE application off JSP, Servlets and raw JDBC onto Spring Boot with a React front end — incrementally, without a big-bang cutover.';
UPDATE projects SET problem = 'I wanted to understand how an older Java web application is put together, and what it takes to modernise one. In the JSP version, page templates, business rules and database access sit close together, which makes each part hard to change or test alone.'
 WHERE slug = 'java-ee-to-spring-boot-migration' AND problem = 'The application was built on JSP, Servlets, JSTL, and hand-written JDBC. Business logic lived in the view layer, every data access path repeated its own connection handling, and there was no clean seam to test against. It still had to keep serving users throughout, so a rewrite-and-swap was never an option.';
UPDATE projects SET approach = 'I separated the application into layers. Spring Boot handles requests and business rules, and SQL Server access moved out of the page templates into its own layer. React and TypeScript screens replace the JSP pages one at a time and call the new API, so old and new pages can exist side by side during the change. Docker gives the parts the same environment on every machine.'
 WHERE slug = 'java-ee-to-spring-boot-migration' AND approach = 'I rebuilt the back end on Spring Boot — Spring MVC for routing, Spring Security for authentication and authorisation, and Spring Data JPA with Hibernate to replace the hand-rolled JDBC — exposing REST and JAX-RS endpoints that the old and new front ends could both call. On the database side I reworked the SQL Server objects the application depended on, tuning queries and rewriting stored procedures and triggers around the new access patterns. The front end moved page by page: JSP views were replaced with React and TypeScript screens, with Bootstrap and jQuery kept alive at the boundary so half-migrated pages kept working during the cutover. Docker-based environments and CI/CD pipelines made each increment deployable on its own.';
UPDATE projects SET outcome = 'The exercise taught me where the seams in an older application are, and why moving one page at a time carries less risk than replacing everything at once. My professional back-end work is in C# and Node.js.'
 WHERE slug = 'java-ee-to-spring-boot-migration' AND outcome = 'Interaction performance improved by about 28%, and the application came off Java EE with no big-bang release — onto a stack the team could actually test and extend.';

-- 6. Optional: the project order chosen in the local admin on 24 Dec. Uncomment to use it live.
-- UPDATE projects SET sort_order = 1 WHERE slug = 'rag-knowledge-assistant';
-- UPDATE projects SET sort_order = 2 WHERE slug = 'azure-devops-mcp-server';
-- UPDATE projects SET sort_order = 3 WHERE slug = 'ar-vr-foundation-website';
-- UPDATE projects SET sort_order = 4 WHERE slug = 'multi-vendor-ecommerce';
-- UPDATE projects SET sort_order = 5 WHERE slug = 'java-ee-to-spring-boot-migration';

COMMIT;
