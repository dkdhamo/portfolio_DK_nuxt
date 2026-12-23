import test from 'node:test'
import assert from 'node:assert/strict'
import { contentPolicy, inlineScripts } from '../shared/csp'
import { createLimiter } from '../server/utils/limits'

test('only executable inline scripts are collected for the policy', () => {
  const html = `<script>a()</script><script type="module">b()</script>
    <script src="/x.js" defer></script><script type="application/ld+json">{"x":1}</script>
    <script type="application/json" id="__NUXT_DATA__">[1]</script><script></script>`
  assert.deepEqual(inlineScripts(html), ['a()', 'b()'])
})
test('the policy never allows arbitrary inline scripts, framing by others or plugins', () => {
  const policy = contentPolicy(['abc='])
  const scripts = policy.split('; ').find(rule => rule.startsWith('script-src'))!
  assert.match(scripts, /'sha256-abc='/)
  assert.doesNotMatch(scripts, /unsafe|\*/)
  assert.match(policy, /object-src 'none'/)
  assert.match(policy, /frame-ancestors 'self'/)
})
test('limiters separate addresses, report the wait, reset, and stay bounded', () => {
  const limit = createLimiter(2, 1000, 2)
  assert.deepEqual([limit('a', 0), limit('a', 1), limit('a', 500)], [0, 0, 1])
  assert.equal(limit('b', 500), 0)
  assert.equal(limit('c', 600), 60)
  assert.equal(limit('a', 1001), 0)
})
