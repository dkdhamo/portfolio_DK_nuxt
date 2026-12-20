import type { H3Event } from 'h3'
import { createError, getRequestHeader, readRawBody } from 'h3'
import type { ContactMessage } from '../../shared/contact'

const maxBytes = 32 * 1024

export async function readContactBody(event: H3Event): Promise<unknown> {
  const type = getRequestHeader(event, 'content-type')?.split(';')[0]?.trim().toLowerCase()
  if (type !== 'application/json') throw createError({ statusCode: 415, statusMessage: 'Expected JSON' })
  const tooLarge = () => createError({ statusCode: 413, statusMessage: 'Message too large' })
  if (Number(getRequestHeader(event, 'content-length')) > maxBytes) throw tooLarge()

  const req = event.node.req
  const chunks: Buffer[] = []
  let size = 0
  // Some adapters supply a buffered request. On Node, count even chunked uploads as they arrive.
  if ('body' in req || 'rawBody' in req || '__unenv__' in req || event.web?.request) {
    const body = await readRawBody(event, false)
    if (body && body.length > maxBytes) throw tooLarge()
    if (body) chunks.push(body)
  } else {
    for await (const chunk of req.iterator({ destroyOnReturn: false })) {
      size += chunk.length
      if (size > maxBytes) {
        req.resume()
        throw tooLarge()
      }
      chunks.push(chunk)
    }
  }
  try {
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)))
  } catch {
    throw createError({ statusCode: 400, statusMessage: 'Invalid JSON' })
  }
}

// A bounded, per-process guard. Use a shared edge rule for a cross-instance quota.
export function createContactLimiter() {
  const buckets = new Map<string, { count: number; until: number }>()
  return (key: string, now = Date.now()) => {
    for (const [address, bucket] of buckets) {
      if (bucket.until > now) break
      buckets.delete(address)
    }
    const current = buckets.get(key)
    if (!current) {
      if (buckets.size >= 4096) return 60
      buckets.set(key, { count: 1, until: now + 600_000 })
      return 0
    }
    if (current.count >= 5) return Math.ceil((current.until - now) / 1000)
    current.count++
    return 0
  }
}

export function contactNotification(input: ContactMessage, recipient: string) {
  return {
    from: 'Portfolio Contact <onboarding@resend.dev>',
    to: recipient,
    replyTo: input.email,
    subject: 'Portfolio Contact: ' + (input.subject || 'New message from ' + input.name),
    text: ['Name: ' + input.name, 'Email: ' + input.email, 'Subject: ' + input.subject, '', input.message].join('\n'),
  }
}
