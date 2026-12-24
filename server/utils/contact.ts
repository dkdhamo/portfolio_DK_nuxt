import type { H3Event } from 'h3'
import { createError, getRequestHeader, readRawBody } from 'h3'
import type { ContactMessage } from '../../shared/contact'
import { createLimiter } from './limits'

export const readContactBody = (event: H3Event) => readJson(event, 32 * 1024)

/** Reads JSON while counting bytes, so a missing or false Content-Length cannot exceed the limit. */
export async function readJson(event: H3Event, maxBytes: number): Promise<unknown> {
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

export const createContactLimiter = () => createLimiter(5, 600_000)

export function contactNotification(input: ContactMessage, recipient: string) {
  return {
    from: 'Portfolio Contact <onboarding@resend.dev>',
    to: recipient,
    replyTo: input.email,
    subject: 'Portfolio Contact: ' + (input.subject || 'New message from ' + input.name),
    text: ['Name: ' + input.name, 'Email: ' + input.email, 'Subject: ' + input.subject, '', input.message].join('\n'),
  }
}
