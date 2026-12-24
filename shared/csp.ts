/** Bodies of the inline scripts a browser would execute. JSON data blocks need no allowance. */
export function inlineScripts(html: string) {
  const found: string[] = []
  for (const [, attributes = '', body = ''] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (/\ssrc\s*=/i.test(attributes) || !body) continue
    const type = attributes.match(/\stype\s*=\s*["']?([^"'\s>]+)/i)?.[1]?.toLowerCase()
    if (!type || ['module', 'text/javascript', 'importmap', 'speculationrules'].includes(type)) found.push(body)
  }
  return found
}

export function contentPolicy(hashes: string[]) {
  return [
    "default-src 'self'",
    `script-src 'self' ${hashes.map(hash => `'sha256-${hash}'`).join(' ')}`.trim(),
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    "connect-src 'self'",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'none'",
    "frame-ancestors 'self'",
    "form-action 'self' https://github.com",
  ].join('; ')
}
