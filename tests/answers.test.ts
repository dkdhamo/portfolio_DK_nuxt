import test from 'node:test'
import assert from 'node:assert/strict'
import { answerAbout, type Facts } from '../shared/answers'
import { retrieve } from '../shared/retrieval'
import { chooseTool } from '../shared/sims'

const facts: Facts = {
  tagline: 'I build event workers, search and APIs.', city: 'Chennai, India', email: 'dk@example.com', openTo: 'I’m open to full-stack engineering roles.',
  main: ['ASP.NET Core', 'Kafka', 'React'],
  skills: ['C# / .NET', 'ASP.NET Core', 'Node.js', 'Java / Spring Boot (learning)', 'REST API design', 'Apache Kafka', 'React', 'React Query', 'SQL Server with EF Core', 'AWS (Lambda, S3)', 'Model Context Protocol', 'Agentic AI / tool calling', 'k6 load testing'],
  jobs: [
    { type: 'work', title: 'Software Engineer', company: 'TransPerfect, Chennai', year: 'May 2025 – Present', description: 'Works on a document product. Led the move to streams. Built an agent.' },
    { type: 'work', title: 'Full Stack Engineer', company: 'Codingmart Technologies, Coimbatore', year: 'Aug 2023 – May 2025', description: 'Client product work. Built an exam platform. Built a library.' },
    { type: 'education', title: 'B.E. Computer Science', company: 'Sri Krishna College, Coimbatore', year: 'May 2020 – May 2024', description: '' },
  ],
  projects: [
    { slug: 'azure-devops-mcp-server', title: 'Azure DevOps MCP Server', summary: 'A tool server.', tools: 'TypeScript, Node.js, Model Context Protocol' },
    { slug: 'load-test-analysis-agent', title: 'Load Test Analysis Agent', summary: 'An agent for load tests.', tools: 'Claude Code, Python, k6' },
    { slug: 'document-search-and-event-workers', title: 'Document Search and Event Workers', summary: 'Large searches.', tools: 'C#, ASP.NET Core, Kafka, Redis' },
    { slug: 'online-exam-platform', title: 'Online Exam Platform', summary: 'An exam platform.', tools: '' },
    { slug: 'java-ee-to-spring-boot-migration', title: 'Java EE to Spring Boot Migration', summary: 'A learning exercise.', tools: 'Java, Spring Boot, React' },
  ],
}
/** What the homepage shows for a question, in the order the page uses. */
function shown(question: string) {
  const known = answerAbout(question, facts)
  if (known) return known.text
  const tool = chooseTool(question)
  return tool === 'documents' ? retrieve(question).best?.text ?? '' : tool
}

test('questions about DK are answered with facts from this site', () => {
  const expected: [question: string, answer: RegExp][] = [
    ['What did you build at TransPerfect?', /^Software Engineer at TransPerfect, Chennai, May 2025 – Present\. Works on a document product\.$/],
    ['When did he start at Codingmart?', /Aug 2023/], ['What did you do in your last job?', /^Full Stack Engineer at Codingmart/], ['Where do you work?', /TransPerfect/],
    ['What is your current role?', /^Software Engineer at TransPerfect/], ['Where did you study?', /^B\.E\. Computer Science, Sri Krishna College/],
    ['How many years of experience do you have?', /^\d\+ years of professional work\. Now Software Engineer/], ['Where are you based?', /Chennai, India/], ['Are you in India?', /Chennai/],
    ['Do you know Kafka?', /^Apache Kafka is on my skills list\. I used it in “Document Search and Event Workers”\.$/], ['Do you know React and Kafka?', /^React and Apache Kafka are on my skills list\.$/],
    ['Do you know .NET?', /^C# \/ \.NET is/], ['Can you build a REST API?', /^REST API design is/], ['Did you deploy to AWS?', /^AWS \(Lambda, S3\) is on my skills list\.$/], ['Do you use MCP?', /^Model Context Protocol is/],
    ['Do you know Java?', /^Java \/ Spring Boot \(learning\) is/], ['Do you know Python?', /^I used Python in “Load Test Analysis Agent”\.$/], ['What is your tech stack?', /^Mostly ASP\.NET Core, Kafka and React\.$/],
    ['Can I see your resume?', /resume is a PDF/], ['What’s your email?', /dk@example\.com/], ['How can I contact you?', /contact form/], ['Are you available for hire?', /open to full-stack/], ['Are you looking for a job?', /open to/],
    ['What have you built?', /^This site shows 5 projects\. The first ones are Azure/], ['What is your biggest project?', /^This site shows/], ['Tell me about the exam platform', /^An exam platform\.$/],
    ['Tell me about yourself', /event workers/], ['Who are you?', /event workers/], ['What do you do?', /event workers/],
  ]
  for (const [question, answer] of expected) assert.match(shown(question), answer, question)
})

test('a question that is only partly understood gets no answer instead of a wrong one', () => {
  for (const question of ['What is your expected salary?', 'What was your last salary?', 'What is your notice period?', 'Can you relocate?', 'Are you open to remote work?', 'Why did you leave Codingmart?',
    'Did you lead a team?', 'Which version of .NET do you use?', 'What failed in your last project?', 'How stable is your work?', 'What is your deployment process?', 'What is your release process?',
    'What performance work did you do?', 'Do you write test cases?', 'Is your code tested?', 'How many years of React experience do you have?', 'Do you know React and Haskell?', 'Did you deploy your last build?', 'What can’t you do?', 'solar system']) {
    assert.equal(shown(question), '', question)
  }
})

test('the sample guide and the sample records still answer their own questions', () => {
  assert.equal(shown('Did build 42 pass?'), 'builds'); assert.equal(shown('Is the deployment finished?'), 'builds')
  assert.equal(shown('Why did the load test fail?'), 'signals'); assert.equal(shown('Why is search slow?'), 'signals')
  assert.match(shown('How do I undo a release?'), /^To undo a release/); assert.match(shown('Where can I check a build?'), /^Check the build status/)
  assert.match(shown('Why did a test fail?'), /^When a test fails/)
})
