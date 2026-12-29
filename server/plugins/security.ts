import { createHash } from 'node:crypto'
import { contentPolicy, inlineScripts } from '../../shared/csp'

// Pages are cached by ISR, so a per-request nonce would be reused. Hashes of the
// actual inline scripts stay correct for every cached copy.
export default defineNitroPlugin(app => {
  if (import.meta.dev) return
  app.hooks.hook('render:response', (response: { body?: unknown; headers?: Record<string, string> }) => {
    if (typeof response.body !== 'string') return
    // @nuxt/image marks failed images with an inline handler. The site does not use the marker.
    const body = response.body.replace(/ onerror="this\.setAttribute\([^"]*\)"/g, '')
    const hashes = [...new Set(inlineScripts(body))]
      .map(script => createHash('sha256').update(script).digest('base64'))
    response.body = body
    response.headers = { ...response.headers, 'content-security-policy': contentPolicy(hashes) }
  })
})
