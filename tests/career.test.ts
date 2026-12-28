import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createClient } from '@libsql/client'
import { asc } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/libsql'
import { experience, skills } from '../server/database/schema'
import { placeOfNew } from '../server/utils/entries'
import { careerSteps, currentJob, employerOf, jobPoints, workedOn, yearsWorked } from '../shared/career'

const jobs = [
  { type: 'work', title: 'Engineer', company: 'First Works, Chennai', year: 'May 2025 – Present' },
  { type: 'work', title: 'Engineer', company: 'Second Shop – Coimbatore', year: 'Aug 2023 – May 2025' },
  { type: 'education', title: 'Degree', company: 'A College', year: 'May 2020 – May 2024' },
]

test('the career steps are the jobs, newest first, above one step for the degree', () => {
  const more = [{ type: 'certification', company: 'A Vendor', year: '2026' }, { type: 'education', company: 'A School', year: '2020' }, ...jobs]
  assert.deepEqual(careerSteps(more), ['First Works', 'Second Shop', 'Degree'])
  assert.deepEqual(careerSteps(jobs.slice(0, 2)), ['First Works', 'Second Shop']); assert.deepEqual(careerSteps([]), [])
})
test('a new job starts at the top of the career, a new skill at the end of its list', async t => {
  const client = createClient({ url: 'file::memory:' }), db = drizzle(client)
  t.after(() => client.close())
  await client.executeMultiple('CREATE TABLE experience (id INTEGER PRIMARY KEY, title TEXT, company TEXT, year TEXT, description TEXT, type TEXT, sort_order INTEGER); CREATE TABLE skills (id INTEGER PRIMARY KEY, name TEXT, category TEXT, sort_order INTEGER)')
  for (const name of ['first', 'second', 'third']) {
    await db.insert(experience).values({ title: name, company: 'X', year: '2026', description: '', type: 'work', sortOrder: placeOfNew('experience') })
    await db.insert(skills).values({ name, category: 'X', sortOrder: placeOfNew('skills') })
  }
  assert.deepEqual((await db.select().from(experience).orderBy(asc(experience.sortOrder))).map(row => row.title), ['third', 'second', 'first'])
  assert.deepEqual((await db.select().from(skills).orderBy(asc(skills.sortOrder))).map(row => row.name), ['first', 'second', 'third'])
})
test('years of experience start with the first job, not with the degree', () => {
  assert.equal(yearsWorked(jobs, '2026-07-31'), 2)
  assert.equal(yearsWorked(jobs, '2026-08-01'), 3)
  assert.equal(yearsWorked([{ type: 'work', company: 'X', year: '2021 – now' }], '2026-01-01'), 5)
  assert.equal(yearsWorked([{ type: 'work', company: 'X', year: 'since a while' }]), 0)
  assert.equal(yearsWorked([]), 0)
  assert.equal(yearsWorked([{ type: 'work', company: 'X', year: 'Jan 2030' }], '2026-01-01'), 0)
})

test('a project names its employer only when the work history does', () => {
  assert.equal(employerOf('First Works, internal tooling', jobs), 'First Works')
  assert.equal(employerOf('second shop', jobs), 'second shop')
  for (const hidden of ['A Client Ltd', 'A College', 'Learning exercise', '', null, undefined]) assert.equal(employerOf(hidden, jobs), '')
  assert.equal(workedOn('Professional work', 'First Works'), 'Professional work at First Works')
  assert.equal(workedOn('Learning exercise', ''), 'Learning exercise')
  assert.equal(currentJob(jobs)?.company, 'First Works, Chennai')
  assert.equal(currentJob(jobs.slice(1)), undefined)
})

test('job descriptions become an opening and points without breaking product names', () => {
  const text = 'Work in C# and ASP.NET Core with Node.js on top. Led the move to Akka.NET Streams. Took a search from 4,096 values to 2 million.'
  assert.deepEqual(jobPoints(text), {
    lead: 'Work in C# and ASP.NET Core with Node.js on top.',
    points: ['Led the move to Akka.NET Streams.', 'Took a search from 4,096 values to 2 million.'],
  })
  assert.deepEqual(jobPoints('Team work\n- Built this. Then that.\n• Fixed it'), { lead: 'Team work', points: ['Built this. Then that.', 'Fixed it'] })
  for (const short of ['', 'One sentence.', 'One sentence. And a second one.']) assert.deepEqual(jobPoints(short), { lead: short, points: [] })
})
