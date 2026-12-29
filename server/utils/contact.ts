import type { H3Event } from 'h3'
import { createError, getRequestHeader, readRawBody } from 'h3'
import type { ContactMessage } from '../../shared/contact'
import { sameHost } from '../database/admin-policy'
import { createLimiter } from './limits'

export const readContactBody = (event: H3Event) => readJson(event, 32 * 1024)

/** True for a form that the browser sends by itself, which happens before the page's scripts are ready. */
export const isPlainForm = (event: H3Event) => /^application\/x-www-form-urlencoded(?:;|$)/i.test(getRequestHeader(event, 'content-type') ?? '')
/** Other sites may not send such a form here. A script on another site is stopped by the JSON rule already. */
export async function readPlainForm(event: H3Event) {
  const origin = getRequestHeader(event, 'origin'), site = getRequestHeader(event, 'sec-fetch-site')
  if (!sameHost(origin, getRequestHeader(event, 'host')) || (site && site !== 'same-origin')) throw createError({ statusCode: 403, statusMessage: 'Sent from another site' })
  return Object.fromEntries(new URLSearchParams(await readText(event, 32 * 1024)))
}

/** Reads JSON while counting bytes, so a missing or false Content-Length cannot exceed the limit. */
export async function readJson(event: H3Event, maxBytes: number): Promise<unknown> {
  const type = getRequestHeader(event, 'content-type')?.split(';')[0]?.trim().toLowerCase()
  if (type !== 'application/json') throw createError({ statusCode: 415, statusMessage: 'Expected JSON' })
  const text = await readText(event, maxBytes)
  try { return JSON.parse(text) } catch { throw createError({ statusCode: 400, statusMessage: 'Invalid JSON' }) }
}

async function readText(event: H3Event, maxBytes: number) {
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
  try { return new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)) }
  catch { throw createError({ statusCode: 400, statusMessage: 'Invalid text' }) }
}

/** The answer to a plain form that could not be accepted. It repeats nothing the visitor sent. */
export function refusalPage(status: number) {
  const reason = status === 429 ? 'There were too many messages. Please wait a few minutes and try again.'
    : status === 400 ? 'Please check your name, your email address and your message of at least 10 characters.' : 'Something went wrong on this site. Please try again.'
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><meta name="color-scheme" content="dark"><title>Message not sent</title>
<body style="margin:0;padding:12vh 24px;background:#141414;color:#fbf9f5;font:18px/1.6 Arial,sans-serif"><h1 style="line-height:1.1">Your message was not sent</h1><p>${reason}</p><p>Go back with your browser’s Back button to keep your text, or <a href="/contact" style="color:inherit">open the contact page again</a>.</p></body></html>`
}

export const createContactLimiter = () => createLimiter(5, 600_000)

/** A message has arrived when the admin has it or when the email went out. The visitor only has to try again when both failed. */
export async function deliver(store: () => PromiseLike<unknown>, tell: (stored: boolean) => Promise<boolean>) {
  let stored = true
  try { await store() } catch (error) {
    stored = false
    // The error itself repeats the whole message, so only its cause goes into the log.
    console.error('Contact message not stored:', String((error as Error).cause ?? (error as Error).name))
  }
  if (!await tell(stored) && !stored) throw createError({ statusCode: 503, statusMessage: 'Message not accepted' })
}

export function contactNotification(input: ContactMessage, recipient: string, stored = true) {
  return {
    from: 'Portfolio Contact <onboarding@resend.dev>',
    to: recipient,
    replyTo: input.email,
    subject: 'Portfolio Contact: ' + (input.subject || 'New message from ' + input.name),
    text: ['Name: ' + input.name, 'Email: ' + input.email, 'Subject: ' + input.subject, '', input.message,
      ...stored ? [] : ['', 'The website could not save this message. This email is the only copy.']].join('\n'),
  }
}
