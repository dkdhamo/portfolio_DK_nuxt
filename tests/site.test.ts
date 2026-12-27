import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { defaultHome, homeProblems, upgradeHome, validHome } from '../shared/home'
import { contrast, themePresets, themeProblems, validLinks } from '../shared/site'
import { entryProblems, pdfProblem, profileProblems, projectProblems, validProject, webLink } from '../shared/publishing'
import { bundledResume } from '../shared/resume'

test('every offered theme is readable and unreadable colours are refused', () => {
  assert.equal(Math.round(contrast('#000000', '#ffffff')), 21)
  for (const [name, theme] of Object.entries(themePresets)) assert.deepEqual(themeProblems(theme), [], name)
  assert.ok(themeProblems({ accent: '#7a2f10', background: '#0d1a17' }).length)
  assert.ok(themeProblems({ accent: '#ff914e', background: '#8899aa' }).length)
  for (const accent of ['red', '#fff', 'url(x)', '#ff914e;}', undefined]) assert.ok(themeProblems({ accent, background: '#0d1a17' }).length)
})
test('older site content gains the new settings and keeps its own', () => {
  const { theme, pages, links, ...old } = defaultHome()
  assert.ok(theme && pages && links)
  old.stops.search.title = 'Kept'
  const home = upgradeHome(old)
  assert.ok(validHome(home))
  assert.equal(home.stops.search.title, 'Kept')
  assert.deepEqual(upgradeHome({ ...old, theme: { accent: 'x' }, links: 'no', pages: null }).theme, theme)
})
test('extra links must be full https addresses', () => {
  assert.ok(validLinks([{ label: 'Blog', url: 'https://example.org/a' }]))
  for (const url of ['', 'http://example.org', 'javascript:alert(1)', 'https://a:b@example.org', '//example.org']) assert.ok(!validLinks([{ label: 'Blog', url }]), url)
  assert.ok(validLinks([{ label: '', url: '' }], true))
  assert.ok(!validLinks(Array(7).fill({ label: 'a', url: 'https://example.org' })))
})
test('problems name the field that needs attention', () => {
  const home = defaultHome()
  assert.deepEqual(homeProblems({ ...home, seo: { title: '', description: '', image: '' } }), [])
  home.stops.tests.title = ' '
  home.world.people = 5000
  home.stories[0]!.to = 'https://example.org'
  const text = homeProblems(home).join('\n')
  for (const part of ['Exam|tests', 'load test must be above the live exam', 'AI project links, entry 1']) assert.match(text, new RegExp(part))
  assert.match(projectProblems({ title: '', projectType: 'Web App', images: [], active: true }).join(), /^Title:/)
  assert.ok(validProject({ title: 'A', projectType: 'Web App', images: [], active: true }))
  assert.match(entryProblems('experience', { title: 'A', type: 'hobby' }).join(), /Type/)
  assert.match(profileProblems({ linkedinUrl: 'linkedin.com/in/x' }).join(), /LinkedIn: use a full https/)
})
test('only complete, plain PDFs are accepted', () => {
  const pdf = (body: string) => new TextEncoder().encode(body)
  assert.equal(pdfProblem(pdf('%PDF-1.7\n1 0 obj\n%%EOF'), 1000), '')
  assert.equal(pdfProblem(readFileSync('public' + bundledResume), 3 * 1048576), '')
  for (const body of ['', '<html>%%EOF', '%PDF-1.7 cut', '%PDF-1.7 /JavaScript (x) %%EOF', '%PDF-1.7 /Launch %%EOF', '%PDF-1.7 ' + 'x'.repeat(1000) + '%%EOF'])
    assert.ok(pdfProblem(pdf(body), 1000), body.slice(0, 30))
  assert.ok(webLink('/api/files/3.pdf', true))
})
test('the library migration can run twice and changes nothing else', () => {
  const db = new DatabaseSync(':memory:')
  try {
    const sql = readFileSync('migrations/studio-library.sql', 'utf8')
    db.exec("CREATE TABLE skills(id INTEGER PRIMARY KEY, name TEXT); INSERT INTO skills VALUES (1, 'C#')")
    db.exec(sql); db.exec(sql)
    db.exec("INSERT INTO studio_hidden VALUES ('skills', 1)")
    assert.throws(() => db.exec("INSERT INTO studio_hidden VALUES ('skills', 1)"))
    assert.equal(db.prepare('SELECT count(*) AS n FROM skills').get()?.n, 1)
  } finally { db.close() }
})

test('pictures on this site may have spaces in their names, other addresses may not', () => {
  const project = { title: 'Shop', slug: 'shop', projectType: 'E-commerce', active: true, sortOrder: 0 }
  // These are the names of the first pictures of two projects. The admin once refused every change to them.
  assert.deepEqual(projectProblems({ ...project, images: ['/img/Screenshot (671)-cropped.png', '/img/Screenshot (668)-cropped.png'] }), [])
  for (const url of [' /img/a.png', '/img/a.png ', '/img/a\nb.png', '/img/a\u00a0b.png', '/img/<b>.png', '/img/ ../x.png', 'https://example.org/a b.png', '// example.org']) assert.ok(!webLink(url, true), JSON.stringify(url))
})
