import test from 'node:test'
import assert from 'node:assert/strict'
import { answerAbout, type Facts } from '../shared/answers'
import { retrieve } from '../shared/retrieval'
import { chooseTool } from '../shared/sims'

const skills = (category: string, names: string) => names.split(' | ').map(name => ({ name, category }))
const facts: Facts = {
  name: 'Dhamodhara Kannan', role: 'Full-Stack Software Engineer', tagline: 'I build event workers, search and APIs.', city: 'Chennai, India', email: 'dk@example.com', phone: '+91 00000 00000',
  links: [{ name: 'LinkedIn', url: 'https://www.linkedin.com/in/example/' }, { name: 'GitHub', url: 'https://github.com/example' }], openTo: 'I’m open to full-stack engineering roles.',
  main: ['ASP.NET Core', 'Kafka', 'React'],
  results: [{ value: '2 million values', label: 'In one grouped search' }, { value: '30+ components', label: 'Shared by three applications' }, { value: '80 MB', label: 'Of text' }],
  skills: [...skills('Backend', 'C# / .NET | ASP.NET Core | Node.js | Java / Spring Boot (learning) | REST API design | Apache Kafka | Akka.NET Streams'), ...skills('Frontend', 'React | TypeScript | Next.js | Angular | React Query | Material UI'),
    ...skills('Data', 'SQL Server with EF Core | MongoDB | Elasticsearch | Redis | Pinecone'), ...skills('Platform & Practices', 'Docker | Kubernetes | Azure DevOps | AWS (Lambda, S3) | Grafana | k6 load testing | Jest / Playwright | Agile / Scrum'),
    ...skills('AI Engineering', 'Model Context Protocol | Agentic AI / tool calling | RAG & embeddings | Claude Code and LLM APIs')],
  jobs: [
    { type: 'work', title: 'Software Engineer', company: 'TransPerfect, Chennai', year: 'May 2025 – Present', description: 'Works on a document product in C#. Led the move to streams. Built an agent.' },
    { type: 'work', title: 'Full Stack Engineer', company: 'Codingmart Technologies, Coimbatore', year: 'Aug 2023 – May 2025', description: 'Client product work with React. Built an exam platform. Built a library.' },
    { type: 'education', title: 'B.E. Computer Science', company: 'Sri Krishna College, Coimbatore', year: 'May 2020 – May 2024', description: '' },
  ],
  projects: [
    { slug: 'azure-devops-mcp-server', title: 'Azure DevOps MCP Server', summary: 'A tool server that lets an AI assistant answer questions about builds.', tools: 'TypeScript, Node.js, Model Context Protocol, Azure DevOps REST API' },
    { slug: 'ai-powered-knowledge-assistant', title: 'AI-Powered Knowledge Assistant', summary: 'A chat assistant that shows its sources.', tools: 'React, TypeScript, Python, Pinecone, embeddings' },
    { slug: 'load-test-analysis-agent', title: 'Load Test Analysis Agent', summary: 'A read-only AI agent for failed load tests.', tools: 'Claude Code, Python, k6' },
    { slug: 'document-search-and-event-workers', title: 'Document Search and Event Workers', summary: 'Large searches in a review product.', tools: 'C#, ASP.NET Core, Kafka, Redis' },
    { slug: 'online-exam-platform', title: 'Online Exam Platform', summary: 'An exam platform for hiring.', tools: '' },
    { slug: 'java-ee-to-spring-boot-migration', title: 'Java EE to Spring Boot Migration', summary: 'A learning exercise.', tools: 'Java, Spring Boot, React, SQL Server' },
    { slug: 'multi-vendor-e-commerce-platform', title: 'Multi-vendor E-commerce Platform', summary: 'A storefront for many sellers.', tools: 'WordPress, PHP, payment gateway integration' },
    { slug: 'ar-vr-foundation-website', title: 'AR-VR Foundation Website', summary: 'A public site.', tools: 'React, JavaScript, responsive CSS' },
  ],
}
/** What the homepage shows for a question, in the order the page uses. */
function shown(question: string) {
  const known = answerAbout(question, facts)
  if (known) return known.text
  const tool = chooseTool(question)
  return tool === 'documents' ? retrieve(question).best?.text ?? '' : tool
}
/** All wrong answers at once, because one rule can change many of them. */
function check(groups: [answer: RegExp, questions: string][]) {
  const wrong = groups.flatMap(([answer, questions]) => questions.split('|').map(question => question.trim()).filter(question => !answer.test(shown(question))).map(question => `${question} → ${shown(question) || 'no answer'}`))
  assert.deepEqual(wrong, [])
}
const nothing = /^$/

test('questions about DK are answered with facts from this site', () => check([
  [/^Software Engineer at TransPerfect, Chennai, May 2025 – Present\. Works on a document product in C#\.$/, 'What did you build at TransPerfect? | What do you do at TransPerfect? | When did you join TransPerfect? | How long have you been at TransPerfect? | Do you still work at TransPerfect? | What technologies do you use at TransPerfect?'],
  [/^Software Engineer at TransPerfect/, 'Where do you work? | Where do you work now? | Where are you working right now? | What are you doing these days? | Who do you work for? | Which company do you work for? | What is your current role? | What is your job title? | What is your designation? | What are your responsibilities? | Describe your current role | What is your current project? | What is your company name? | Are you employed? | Current employer? | What is your day job?'],
  [/^Full Stack Engineer at Codingmart Technologies, Coimbatore, Aug 2023 – May 2025/, 'What did you do in your last job? | What was your previous company? | Where did you work before? | What did you do before TransPerfect? | When did he start at Codingmart? | Tell me about Codingmart | How long did you work at Codingmart? | What was your role at Codingmart? | What technologies did you use at Codingmart?'],
  [/^\d\+ years of professional work: TransPerfect \(May 2025 – Present\) and Codingmart Technologies \(Aug 2023 – May 2025\)\.$/, 'Where have you worked? | Which companies have you worked for? | What is your work history? | Tell me about your career | When did you start working?'],
  [/^\d\+ years of professional work\. Now Software Engineer at TransPerfect, Chennai\.$/, 'How many years of experience do you have? | How much experience do you have? | How long have you been a developer? | What is your background? | Are you a senior engineer? | Are you a fresher? | Total experience? | how many yrs of exp | Do you have work experience? | Overall experience?'],
  [/^B\.E\. Computer Science, Sri Krishna College, Coimbatore, May 2020 – May 2024\.$/, 'Where did you study? | What is your degree? | Did you go to college? | Which college did you go to? | What was your major? | When did you graduate? | What is your highest qualification? | What is your year of passing? | Which course did you complete? | What is your college name?'],
  [/^I am based in Chennai, India\.$/, 'Where are you based? | Where do you live? | Where are you from? | Where are you now? | Where do you stay? | Are you in India? | Are you in Chennai? | What is your current location?'],
]))

test('it quotes skills, tools and projects', () => check([
  [/^Mostly ASP\.NET Core, Kafka and React\.$/, 'What is your tech stack? | What technologies do you use? | What are your technical skills? | What are your key skills? | What are you good at? | What is your strongest skill? | What is your area of expertise? | What tools do you use at work?'],
  [/^C# \/ \.NET, Java \/ Spring Boot \(learning\), TypeScript and SQL Server with EF Core are on my skills list\. In projects I also used Python, PHP and JavaScript\.$/, 'What languages do you know? | Which programming languages do you use? | What is your main language?'],
  [/^From my skills list\. Data: SQL Server with EF Core, MongoDB, Elasticsearch, Redis and Pinecone\.$/, 'Which databases do you know? | Do you have experience with databases? | Are you a data engineer?'],
  [/^From my skills list\. Frontend: React, TypeScript/, 'Do you do frontend? | What are your front-end skills? | Are you a front end developer?'],
  [/^From my skills list\. Backend: C# \/ \.NET, .+ and more\. Frontend: React, .+ and more\.$/, 'Backend or frontend?'],
  [/^From my skills list\. AI Engineering: Model Context Protocol, /, 'Do you have AI experience? | What is your GenAI experience? | Are you an AI engineer? | Which LLMs do you use?'],
  [/^From my skills list\. Cloud: AWS \(Lambda, S3\)\.$/, 'Do you have cloud experience? | Which cloud platforms do you know?'], [/^From my skills list\. Platform & Practices: Docker, /, 'Do you have DevOps skills?'],
  [/^From my skills list\. Testing: k6 load testing and Jest \/ Playwright\.$/, 'Which testing tools do you know? | Do you do load testing? | Do you do unit testing? | Do you have load testing experience?'], [/^From my skills list\. Messaging: Apache Kafka and Akka\.NET Streams\.$/, 'Do you know message queues? | Do you know event-driven architecture?'],
  [/^Apache Kafka is on my skills list\. I used it in “Document Search and Event Workers”\.$/, 'Do you know Kafka? | kafka | Do you have hands-on experience with Kafka? | Which of your projects uses Kafka? | What have you done with Kafka? | whats ur experience in kafka'],
  [/^React and Apache Kafka are on my skills list\.$/, 'Do you know React and Kafka?'], [/^React is on my skills list\. I used it in “AI-Powered/, 'Are you good at React? | Are you a React developer? | Do you know react js? | Do you know ReactJS?'], [/^React Query is on my skills list\.$/, 'Do you know React Query?'],
  [/^C# \/ \.NET is/, 'Do you know .NET? | Do you know C#? | Do you know C sharp? | Are you a .NET developer?'], [/^ASP\.NET Core is on my skills list\. I used it in/, 'Do you know .NET Core? | Do you know ASP.NET?'], [/^REST API design is on my skills list\.$/, 'Can you build a REST API? | Do you know RESTful APIs? | Have you built web APIs?'],
  [/^AWS \(Lambda, S3\) is on my skills list\.$/, 'Did you deploy to AWS?'], [/^Model Context Protocol is/, 'Do you use MCP?'], [/^Java \/ Spring Boot \(learning\) is/, 'Do you know Java? | Do you know core Java?'], [/^RAG & embeddings are on/, 'What is RAG?'], [/^Claude Code and LLM APIs are/, 'Do you use Claude?'],
  [/^Next\.js is/, 'Do you know next js? | Do you know Next.js?'], [/^SQL Server with EF Core is/, 'Do you know SQL? | Do you know Entity Framework? | Do you know Microsoft SQL Server? | Do you know MS SQL?'],
  [/^ASP\.NET Core and REST API design are on my skills list\.$/, 'Do you know ASP.NET Core Web API?'], [/^Material UI is on my skills list\.$/, 'Do you know Material UI? | Do you know MUI?'], [/^Java \/ Spring Boot \(learning\) is on my skills list\. I used it in “Java EE/, 'Do you know Spring Boot?'], [/^Azure DevOps is on my skills list\. I used it in “Azure/, 'Do you know Azure DevOps? | Do you know Azure?'],
  [/^TypeScript is on my skills list\. I used JavaScript in “AR-VR Foundation Website”\.$/, 'JavaScript or TypeScript? | Do you know JS and TS?'], [/^I used Python and Pinecone in “AI-Powered Knowledge Assistant”\.$/, 'Do you know Python and Pinecone?'], [/^Elasticsearch is/, 'Do you know elastic search?'], [/^MongoDB is/, 'Do you know mongo? | Do you know Mongo DB?'],
  [/^I used Python in “AI-Powered Knowledge Assistant”\.$/, 'Do you know Python?'], [/^I used responsive CSS in “AR-VR Foundation Website”\.$/, 'Do you know CSS?'], [/^I used payment gateway integration in “Multi-vendor E-commerce Platform”\.$/, 'Have you done payment gateway integration?'],
  [/^This site shows 8 projects\. The first ones are Azure/, 'What have you built? | What is your biggest project? | Show me your projects | Can I see your work? | Show me your work | What projects have you worked on? | What have you developed? | Which applications have you built? | What did you build recently? | Do you have case studies? | portfolio | Can you share your portfolio?'],
  [/^An exam platform for hiring\.$/, 'Tell me about the exam platform | exam platform | How many people used the exam platform? | What problem does the exam platform solve?'], [/^A read-only AI agent for failed load tests\.$/, 'Tell me about your AI agent | Have you built AI agents? | Tell me about the load test agent'],
  [/^A learning exercise\.$/, 'Tell me about the migration'], [/^A tool server that lets/, 'What is the MCP server?'], [/^Large searches in a review product\.$/, 'Tell me about the event workers | What is your experience in search?'], [/^A chat assistant that shows its sources\.$/, 'Tell me about the knowledge assistant'],
]))

test('it introduces DK, shows the ways to reach DK, and says what it is', () => check([
  [/^Dhamodhara Kannan, Full-Stack Software Engineer\. I build event workers, search and APIs\.$/, 'Tell me about yourself | Who are you? | Who is DK? | What do you do? | hi | Hello! | Good morning | How are you? | Introduce yourself | Are you a developer? | Are you a software engineer? | Are you a full stack developer? | tell me abt urself'],
  [/^Dhamodhara Kannan, DK for short\.$/, 'What is your name? | whats ur name | Hi, what is your full name? | What does DK stand for?'],
  [/^My resume is a PDF/, 'Can I see your resume? | Hi, can I see your resume? | I’d like to see your resume | pls share your updated resume | cv | resme | Can you email me your CV?'],
  [/^Write to dk@example\.com, call \+91 00000 00000, or use the contact form\.$/, 'What’s your email? | How can I contact you? | How do I get in touch? | What is your phone number? | Can we talk? | Can we schedule a call? | I want to contact you | Are you available for an interview? | Can I message you? | how to reach u'],
  [/^My LinkedIn profile is linkedin\.com\/in\/example\.$/, 'Do you have LinkedIn? | linked in | Share your LinkedIn profile'], [/^My GitHub profile is github\.com\/example\.$/, 'Where is your GitHub? | Can I see your code?'],
  [/^I’m open to full-stack engineering roles\.$/, 'Are you available for hire? | Are you looking for a job? | Are you currently looking for new opportunities? | Are you looking for a job change? | We want to hire you | We have a role for you | I have a job for you | Do you want to work with us? | What kind of role are you looking for? | Are you open to full stack roles? | r u available | im looking for a developer'],
  [/^From my work: 2 million values in one grouped search\. And 30\+ components: Shared by three applications\.$/, 'What are you proud of? | What is your biggest achievement? | Why should we hire you? | What makes you different?'],
  [/^This is my portfolio\. It is made with Nuxt/, 'Who made this website? | What is this? | What is this site? | What tech is this site built with? | How is this website made?'], [/^No AI answers here\./, 'Is this AI? | Are you a bot? | Are you human? | Is this ChatGPT? | Am I talking to a real person?'], [/^Ask about my work/, 'help | What can I ask?'],
]))

test('one slip of the finger does not matter', () => check([
  [/^\d\+ years/, 'What is your experiance?'], [/^TypeScript is/, 'Do you know typscript?'], [/^Kubernetes is/, 'Do you know kubernates?'], [/^Write to/, 'How can I contct you?'], [/^I’m open/, 'Are you avaliable?'], [/^Mostly/, 'What technolgies do you use? | What are your skils?'], [/^B\.E\./, 'Which colege did you go to?'],
]))

test('a question that is only partly understood gets no answer instead of a wrong one', () => check([
  [nothing, 'What is your expected salary? | What was your last salary? | What is your current CTC? | What is your notice period? | When can you start? | When can you join? | When are you available? | Can you relocate? | Are you open to remote work? | Do you need visa sponsorship? | What is your hourly rate?'],
  [nothing, 'Why did you leave Codingmart? | Why did you join TransPerfect? | Why are you looking for a job? | Do you like your job? | Do you like React? | What does TransPerfect do? | Where is TransPerfect located? | Who is your manager? | Did you lead a team? | How big is your team? | Did you work at Google? | What is your last working day?'],
  [nothing, 'Which version of .NET do you use? | What failed in your last project? | How stable is your work? | What is your deployment process? | What is your release process? | What performance work did you do? | Do you write test cases? | Is your code tested? | How many years of React experience do you have? | When did you use Kafka?'],
  [nothing, 'Do you know React and Haskell? | Do you know Haskell? | Do you know Rust? | Do you know Vue? | Do you know PostgreSQL? | Do you know system design? | Do you know Kafka Streams? | Where did you learn React? | Did you deploy your last build? | What can’t you do? | What don’t you know? | solar system | constructor'],
  [nothing, 'How old are you? | Are you married? | What are your hobbies? | What is your weakness? | What languages do you speak? | Do you speak English? | What is your CGPA? | What is your address? | Where exactly do you live in Chennai? | Are you good? | Is React better than Angular? | Do you hate React? | Can you build a website? | asdf | why | ???'],
]))

test('the sample guide and the sample records still answer their own questions', () => check([
  [/^builds$/, 'Did build 42 pass? | Is the deployment finished?'], [/^signals$/, 'Why did the load test fail? | Why is search slow? | load test'],
  [/^To undo a release/, 'How do I undo a release?'], [/^Check the build status/, 'Where can I check a build?'], [/^When a test fails/, 'Why did a test fail?'],
]))

test('an empty profile gives fewer answers, and never half a sentence', () => {
  const empty: Facts = { name: '', role: '', tagline: '', city: '', email: '', phone: '', links: [{ name: 'LinkedIn', url: '' }], openTo: '', main: [], results: [], skills: [], jobs: [], projects: [] }
  for (const question of ['Who are you?', 'hi', 'What is your name?', 'Where do you live?', 'Where do you work now?', 'What are you doing now?', 'What is your work history?', 'Do you know React?', 'What are your skills?', 'What languages do you know?', 'Do you have LinkedIn?', 'How can I contact you?',
    'Are you looking for a job?', 'We have a job for you', 'Show me your projects', 'What are you proud of?', 'Why should I hire you?', 'Where did you study?', 'How much experience do you have?']) assert.equal(answerAbout(question, empty), undefined, question)
  assert.equal(answerAbout('How can I contact you?', { ...empty, email: 'dk@example.com' })?.text, 'Write to dk@example.com, or use the contact form.')
  assert.equal(answerAbout('Who are you?', { ...empty, name: 'DK' })?.text, 'DK.')
})

test('LinkedIn and GitHub open the profile itself, and the click is counted like the other links', () => {
  assert.deepEqual(answerAbout('Do you have GitHub?', facts), { text: 'My GitHub profile is github.com/example.', source: 'my contact page', to: 'https://github.com/example', link: 'Open GitHub', track: 'social:github' })
})
