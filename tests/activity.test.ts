import test from 'node:test'
import assert from 'node:assert/strict'
import { describeChange, describeClick } from '../shared/activity'

test('the activity list says in words what changed', () => {
  for (const [action, target, words] of [
    ['PUT', '/api/admin/home', 'Published the site content'],
    ['PUT', '/api/content/personal', 'Saved the profile'],
    ['PUT', '/api/admin/drafts', 'Saved a private draft'],
    ['POST', '/api/admin/entries/skills', 'Added a skill'],
    ['PUT', '/api/admin/entries/experience/3', 'Changed an experience entry'],
    ['DELETE', '/api/admin/entries/highlights/2', 'Deleted a result'],
    ['PUT', '/api/admin/entries/skills/order', 'Changed the order of the skills'],
    ['PUT', '/api/admin/projects/4/visibility', 'Showed or hid a project'],
    ['PUT', '/api/admin/projects/order', 'Changed the order of the projects'],
    ['POST', '/api/admin/files', 'Added a resume file'],
    ['PUT', '/api/admin/contacts/9', 'Marked a message as read or new'],
    ['PUT', '/api/admin/constructor/1', 'Another change'],
    ['PATCH', '/api/admin/projects/1', 'Another change'],
  ] as const) assert.equal(describeChange(action, target), words, action + ' ' + target)
})

test('the statistics name every clicked link', () => {
  for (const [code, words] of [
    ['cv_download', 'Resume'], ['cta_get_in_touch', 'Contact'], ['social:linkedin', 'LinkedIn'], ['email_click', 'Email address'],
    ['case_study:rag-knowledge-assistant', 'Case study: rag knowledge assistant'], ['repo:azure-devops-mcp-server', 'Source code: azure devops mcp server'],
    ['outbound:my-blog.example', 'my-blog.example'], ['something_new', 'something_new'], ['', 'A link'], ['constructor', 'constructor'],
  ] as const) assert.equal(describeClick(code), words, code)
})
