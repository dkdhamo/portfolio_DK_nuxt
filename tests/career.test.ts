import { test } from 'node:test'
import assert from 'node:assert/strict'
import { currentJob, employerOf, jobPoints, workedOn, yearsWorked } from '../shared/career'

const jobs = [
  { type: 'work', title: 'Engineer', company: 'First Works, Chennai', year: 'May 2025 – Present' },
  { type: 'work', title: 'Engineer', company: 'Second Shop – Coimbatore', year: 'Aug 2023 – May 2025' },
  { type: 'education', title: 'Degree', company: 'A College', year: 'May 2020 – May 2024' },
]

test('years of experience start with the first job, not with the degree', () => {
  assert.equal(yearsWorked(jobs, new Date(2026, 6, 31)), 2)
  assert.equal(yearsWorked(jobs, new Date(2026, 7, 1)), 3)
  assert.equal(yearsWorked([{ type: 'work', company: 'X', year: '2021 – now' }], new Date(2026, 0, 1)), 5)
  assert.equal(yearsWorked([{ type: 'work', company: 'X', year: 'since a while' }]), 0)
  assert.equal(yearsWorked([]), 0)
  assert.equal(yearsWorked([{ type: 'work', company: 'X', year: 'Jan 2030' }], new Date(2026, 0, 1)), 0)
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
