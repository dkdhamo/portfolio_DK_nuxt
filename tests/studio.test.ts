import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync, mkdtempSync, mkdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { defaults, validHome } from '../shared/home'
import { walkthrough, walkthroughs } from '../shared/architecture'
import { emptyPresentation, validPresentation, validProfile, validProject, validEntry } from '../shared/publishing'

test('editable walkthroughs preserve defaults and allow an explicit opt-out', () => {
  for (const [slug, flow] of Object.entries(walkthroughs)) {
    assert.ok(validPresentation({...emptyPresentation(), flow}), slug)
    assert.equal(walkthrough(slug, null),flow)
    assert.equal(walkthrough(slug,{flow:null}),undefined)
    assert.equal(walkthrough('new-project',{flow}),flow)
    assert.equal(validPresentation({...emptyPresentation(),flow:{...flow, trace:[]}}),false)
  }
})
test('project image descriptions and valid URLs are required', () => {
  const project = {slug:'test', title:'Title', projectType:'Demo', active:true, sortOrder:0, images:[]}
  assert.ok(validProject(project))
  assert.ok(!validProject({...project,presentation:{...emptyPresentation(),image:'/api/media/1.webp'}}))
  for (const url of ['javascript:alert(1)','//bad.example','/../test','/%2fexample','https://user:pw@example.org']) {
    assert.ok(!validProject({...project,images:[url]}))
    assert.ok(!validProfile({profileImageUrl:url}))
  }
  assert.ok(validProfile({profileImageUrl:'/api/media/1.webp'}))
  assert.ok(!validProfile({admin:'yes'}))
  assert.ok(validEntry('experience',{type:'certification',title:'Test'}))
  assert.ok(!validEntry('skills',{name:''}))
})
test('draft rows may be incomplete while the public homepage stays valid', () => {
  const content = structuredClone(defaults)
  content.technologies.push('')
  assert.ok(validHome(content,true))
  assert.ok(!validHome(content))
  content.technologies.pop()
  content.stories.pop()
  assert.ok(validHome(content))
  content.passages.pop()
  assert.ok(!validHome(content))
})
test('migration is repeatable and removes project presentation on deletion', () => {
  const db = new DatabaseSync(':memory:')
  try {
    const sql = readFileSync('migrations/studio.sql','utf8')
    db.exec('CREATE TABLE projects(id INTEGER PRIMARY KEY); INSERT INTO projects VALUES (1)')
    db.exec(sql)
    db.exec(sql)
    db.exec("INSERT INTO project_presentation VALUES(1,'{}'); DELETE FROM projects")
    assert.equal(db.prepare('SELECT * FROM project_presentation').get(),undefined)
  } finally { db.close() }
})
test('local backup and restore verify data without replacing the original', t => {
  const cwd = mkdtempSync(resolve(tmpdir(),'dk-backup-'))
  t.after(() => rmSync(cwd,{recursive:true,force:true}))
  mkdirSync(resolve(cwd,'.data'))
  const db = new DatabaseSync(resolve(cwd,'.data/local.db'))
  db.exec("CREATE TABLE sample(name TEXT); INSERT INTO sample VALUES('DK')")
  db.close()
  const run = (action:string) => spawnSync(process.execPath,[resolve('scripts/local-backup.mjs'),action,'test'],{cwd})
  for (const action of ['backup','restore']) {
    const child = run(action)
    assert.equal(child.status,0,child.stderr.toString())
    assert.notEqual(run(action).status,0)
  }
  const copy = new DatabaseSync(resolve(cwd,'.data/restored-test.db'),{readOnly:true})
  try { assert.equal(copy.prepare('SELECT name FROM sample').get()?.name,'DK') }
  finally { copy.close() }
})
