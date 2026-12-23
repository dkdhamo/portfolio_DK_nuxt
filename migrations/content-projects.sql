-- REVIEW BEFORE RUNNING. Adds four case studies to the live database.
-- Nothing in the app runs this file. Take a backup first (turso db shell <name> .dump > backup.sql).
-- Safe to run twice: a project that already exists is left alone.
-- To add one without showing it yet, change its last value from 1 to 0 and publish it later in Admin > Projects.
BEGIN;
-- Makes room after the first two projects. Only the first run moves anything.
UPDATE projects SET sort_order = sort_order + 4
 WHERE sort_order > 2 AND NOT EXISTS (SELECT 1 FROM projects WHERE slug = 'load-test-analysis-agent');

INSERT INTO projects (slug, title, project_type, client, tools, year, summary, problem, approach, outcome, preview_url, repo_url, thumbnail_url, images, sort_order, active)
SELECT 'load-test-analysis-agent',
  'Load Test Analysis Agent',
  'Developer Tooling',
  'TransPerfect, internal developer tooling',
  'Claude Code, Model Context Protocol, Node.js, Python, k6, Prometheus, Kibana',
  '',
  'A read-only AI agent that investigates failed nightly load tests and writes a report with the likely cause and the evidence for it.',
  'Load tests run every night. When one gets slower, the evidence is spread over several places: the test results, the pipeline log, the application logs and the metrics. Someone has to open each one, line up the times and work out what came first before any repair can start.',
  'I gave the agent the same sources an engineer would open. A Node.js server that I wrote for the Model Context Protocol lets it read application logs, metrics and test results, and a Python script turns the long pipeline log into something short enough to read. Written instructions set the order of the investigation, so each run follows the same steps and compares the sources instead of trusting the first one. The agent can only read. A second agent has one job: it publishes the finished report.',
  'I use it every day. A failed night starts with a report that names the likely cause and shows the evidence for it, and an engineer decides what to do next.',
  '',
  '',
  '/img/share/load-test-analysis-agent.jpg',
  '[]',
  3,
  1
 WHERE NOT EXISTS (SELECT 1 FROM projects WHERE slug = 'load-test-analysis-agent');

INSERT INTO projects (slug, title, project_type, client, tools, year, summary, problem, approach, outcome, preview_url, repo_url, thumbnail_url, images, sort_order, active)
SELECT 'document-search-and-event-workers',
  'Document Search and Event Workers',
  'Backend',
  'TransPerfect, document review product',
  'C#, ASP.NET Core, Kafka, Akka.NET Streams, Elasticsearch, MongoDB, Redis, Kubernetes',
  '',
  'Back-end work on a document review product: searches with up to 2 million values, documents with more than 80 MB of text, and event workers that can pause and recover.',
  'The product had three limits. A grouped search failed above 4,096 values, because each value became a clause of its own. Some documents had more than 80 MB of extracted text, too much for a single field. And the event workers were packaged with the API, so the two could not run separately.',
  'For the search, I replaced the separate clauses with lists of values, and split those lists into chunks that Elasticsearch accepts. For the large documents, I split the text into linked parts, so a search inside any part still finds the document. I also led the move of the workers to Akka.NET Streams, in a service of their own. Each partition has its own stream, which keeps events in order, and a shared limit controls how much work runs at the same time. A worker confirms an event only after processing it. Redis records the state of each event, and an event that keeps failing goes to a dead-letter queue.',
  'One search now accepts about 2 million values, and text from the largest documents can be searched. Workers can pause, resume, and finish the work they hold before they shut down. An event that keeps failing is set aside while the others continue.',
  '',
  '',
  '/img/share/document-search-and-event-workers.jpg',
  '[]',
  4,
  1
 WHERE NOT EXISTS (SELECT 1 FROM projects WHERE slug = 'document-search-and-event-workers');

INSERT INTO projects (slug, title, project_type, client, tools, year, summary, problem, approach, outcome, preview_url, repo_url, thumbnail_url, images, sort_order, active)
SELECT 'online-exam-platform',
  'Online Exam Platform',
  'Web App',
  'Codingmart Technologies',
  '',
  '',
  'A supervised multiple-choice exam platform for hiring. It held 2,000 people at the same time in a live exam.',
  'In a hiring exam, everyone starts together. There is no quiet period to recover in, and a candidate who loses access may lose the opportunity. The platform has to be ready for its busiest moment from the first minute.',
  'I built the platform for multiple-choice questions taken under supervision. A load test used 4,000 simulated users, twice as many as the people in the live exam, to check that there was room to spare.',
  '2,000 people took a live exam at the same time. The platform also held 4,000 simulated users in the load test.',
  '',
  '',
  '/img/share/online-exam-platform.jpg',
  '[]',
  5,
  1
 WHERE NOT EXISTS (SELECT 1 FROM projects WHERE slug = 'online-exam-platform');

INSERT INTO projects (slug, title, project_type, client, tools, year, summary, problem, approach, outcome, preview_url, repo_url, thumbnail_url, images, sort_order, active)
SELECT 'material-ui-component-library',
  'Material UI Component Library',
  'Web App',
  'Codingmart Technologies',
  'React, TypeScript, Material UI, npm',
  '',
  'More than 30 shared interface components, published as a private package and used by three applications.',
  'Three applications needed the same kinds of controls. Building them separately means solving the same problem three times, and the copies slowly stop matching.',
  'I built the components on Material UI, with one theme behind them. Larger components are made of smaller parts that can be rearranged, so an application can change a layout without copying the code. The library is a private npm package with version numbers, so each application chooses when to take an update.',
  'Three applications use the library, which has more than 30 components. A fix is made once and reaches each application with its next update.',
  '',
  '',
  '/img/share/material-ui-component-library.jpg',
  '[]',
  6,
  1
 WHERE NOT EXISTS (SELECT 1 FROM projects WHERE slug = 'material-ui-component-library');

-- Pictures for shared links. The old covers are SVG files or screenshots; LinkedIn and WhatsApp do not show SVG.
UPDATE projects SET thumbnail_url = '/img/share/azure-devops-mcp-server.jpg'
 WHERE slug = 'azure-devops-mcp-server' AND thumbnail_url = '/img/projects/cover-mcp-server.svg';
UPDATE projects SET thumbnail_url = '/img/share/rag-knowledge-assistant.jpg'
 WHERE slug = 'rag-knowledge-assistant' AND thumbnail_url = '/img/projects/cover-rag-assistant.svg';
UPDATE projects SET thumbnail_url = '/img/share/java-ee-to-spring-boot-migration.jpg'
 WHERE slug = 'java-ee-to-spring-boot-migration' AND thumbnail_url = '/img/projects/cover-springboot-migration.svg';
UPDATE projects SET thumbnail_url = '/img/share/ar-vr-foundation-website.jpg'
 WHERE slug = 'ar-vr-foundation-website' AND thumbnail_url = '/img/Screenshot (667)-cropped.png';
UPDATE projects SET thumbnail_url = '/img/share/multi-vendor-ecommerce.jpg'
 WHERE slug = 'multi-vendor-ecommerce' AND thumbnail_url = '/img/Screenshot (671)-cropped.png';

COMMIT;
