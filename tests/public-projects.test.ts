import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createClient } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'
import { projects } from '../server/database/schema'
import { publicProjects, publicStudy } from '../server/database/public-projects'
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
