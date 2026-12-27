import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createClient } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'
import { presentations, projects } from '../server/database/schema'
import { newNames, publicProjects, publicStudy, renamedTo } from '../server/database/public-projects'
import { walkthrough } from '../shared/architecture'
import { defaultHome, followProjects, validHome } from '../shared/home'
import { originOf, projectMeta } from '../shared/projectMeta'
import { emptyPresentation } from '../shared/publishing'
import { guide, retrieve } from '../shared/retrieval'

test('navigation wraps, skips drafts, breaks ties by ID and uses one statement per detail', async t => {
  const client = createClient({ url: 'file::memory:' })
  t.after(() => client.close())
  await client.execute(`CREATE TABLE projects (
    id INTEGER PRIMARY KEY, slug TEXT UNIQUE, title TEXT, project_type TEXT, client TEXT, tools TEXT,
    year TEXT, summary TEXT, problem TEXT, approach TEXT, outcome TEXT, preview_url TEXT, repo_url TEXT,
    thumbnail_url TEXT, images TEXT, sort_order INTEGER, active INTEGER
  )`)
  let statements = 0
  const db = drizzle(client, { logger: { logQuery() { statements++ } } })
  const add = (slug: string, sortOrder: number, active = true) => db.insert(projects).values({
    slug, title: slug.toUpperCase(), sortOrder, active, client: 'Fixture', tools: 'SQL',
    projectType: 'Web', thumbnailUrl: '', outcome: 'Full detail',
  })
  await add('draft', 0, false)
  assert.deepEqual(await publicProjects(db), [])
  await add('last', 5)
  assert.equal((await publicStudy(db, 'last'))?.next, null)
  await add('one', 1)
  await add('two', 1)
  await add('hidden', 3, false)
  const list = await publicProjects(db)
  assert.deepEqual(list.map(x => x.slug), ['one', 'two', 'last'])
  assert.ok(list.every(x => !('outcome' in x) && !('client' in x)))
  assert.ok(!('client' in (await publicStudy(db, 'one'))!))
  const history = [{ type: 'work', company: 'Fixture, Chennai', year: '2025' }]
  assert.deepEqual([(await publicProjects(db))[0]!.employer, (await publicProjects(db, history))[0]!.employer, (await publicStudy(db, 'one', history))!.employer], ['', 'Fixture', 'Fixture'])
  for (const [slug, next] of [['one','two'], ['two','last'], ['last','one']] as const) {
    statements = 0
    const study = await publicStudy(db, slug)
    assert.equal(statements, 1)
    assert.equal(study?.outcome, 'Full detail')
    assert.equal(study?.next?.slug, next)
    assert.equal(study?.next?.title, next.toUpperCase())
  }
  for (const slug of ['hidden', 'draft', 'missing']) assert.equal(await publicStudy(db, slug), null)
})

test('ranked passages yield the exact source and a bounded score', () => {
  for (const item of guide) {
    const { best, matches } = retrieve(item.question)
    assert.equal(best?.text, item.text)
    assert.ok(matches.every(x => x.score >= 0 && x.score <= 1))
    assert.ok(best?.overlap.length)
  }
  assert.deepEqual(retrieve('BUILD build!'), retrieve('build'))
})

test('empty and ungrounded queries return no source', () => {
  for (const query of ['', '!!!', 'how do I', 'solar system']) {
    assert.equal(retrieve(query).best, null)
  }
})

test('a renamed project is found under its old names, and the homepage follows it', async t => {
  const client = createClient({ url: 'file::memory:' })
  t.after(() => client.close())
  await client.executeMultiple(`CREATE TABLE projects (
    id INTEGER PRIMARY KEY, slug TEXT UNIQUE, title TEXT, project_type TEXT, client TEXT, tools TEXT,
    year TEXT, summary TEXT, problem TEXT, approach TEXT, outcome TEXT, preview_url TEXT, repo_url TEXT,
    thumbnail_url TEXT, images TEXT, sort_order INTEGER, active INTEGER
  ); CREATE TABLE project_presentation (project_id INTEGER PRIMARY KEY, content TEXT NOT NULL)`)
  const db = drizzle(client)
  const add = async (id: number, slug: string, former: string[] | null, active = true) => {
    await db.insert(projects).values({ id, slug, title: slug, sortOrder: id, active, client: '', tools: '', projectType: 'Web', thumbnailUrl: '' })
    if (former) await db.insert(presentations).values({ projectId: id, content: { ...emptyPresentation(), former } })
  }
  await add(1, 'exam-platform', ['online-exam-platform', 'exams'])
  await add(2, 'agent', []); await add(3, 'plain', null); await add(4, 'secret', ['hidden-once'], false); await add(5, 'exams', null)
  assert.equal(await renamedTo(db, 'online-exam-platform'), 'exam-platform')
  for (const name of ['hidden-once', 'never-used', 'agent', "x' or 1=1 --"]) assert.equal(await renamedTo(db, name), undefined)
  // Project 5 uses the name "exams" today, so it is not an old name of project 1.
  assert.deepEqual([...await newNames(db)], [['online-exam-platform', 'exam-platform'], ['hidden-once', 'secret']])

  const home = defaultHome()
  home.scenes = [{ project: 'online-exam-platform', shown: false }, { project: 'exam-platform', shown: true }, { project: 'agent', shown: true }]
  home.stories = [{ to: '/portfolio/online-exam-platform', link: 'Exam' }, { to: '/about', link: 'About' }]
  const followed = followProjects(home, await newNames(db))
  assert.equal(followed.stops.tests.project, 'exam-platform'); assert.equal(followed.stops.ai.project, home.stops.ai.project)
  assert.deepEqual(followed.stories.map(story => story.to), ['/portfolio/exam-platform', '/about'])
  assert.deepEqual(followed.scenes.map(item => item.project), ['exam-platform', 'agent']); assert.ok(validHome(followed))
  assert.equal(followProjects(home, new Map()), home)
})

test('a new web address name does not change the model, the category or the steps', () => {
  const former = ['online-exam-platform']
  assert.deepEqual(projectMeta('exam-platform', 'Web App', { former }), projectMeta('online-exam-platform', 'Web App'))
  assert.equal(originOf('exam-platform', { former }), 'online-exam-platform'); assert.equal(originOf('constructor'), 'constructor')
  assert.equal(projectMeta('constructor', 'Web').model, 'stack')
  assert.equal(walkthrough('exam-platform', { former }), walkthrough('online-exam-platform')); assert.equal(walkthrough('exam-platform', { former, flow: null }), undefined)
})
