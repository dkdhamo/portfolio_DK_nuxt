import type { H3Event } from 'h3'
import { Resend } from 'resend'
import { looksAutomatic, parseContact, type ContactMessage } from '../../shared/contact'
import { useDb } from '../database/client'
import { contactSubmissions } from '../database/schema'
import { contactNotification, createContactLimiter, deliver, isPlainForm, readContactBody, readPlainForm, refusalPage } from '../utils/contact'

const limit = createContactLimiter()

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store')
  if (!isPlainForm(event)) {
    await receive(event, await readContactBody(event))
    return { success: true }
  }
  try {
    await receive(event, await readPlainForm(event))
  } catch (error) {
    const status = (error as { statusCode?: number }).statusCode ?? 500
    if (status >= 500) console.error('Contact form failed:', (error as Error).name)
    setResponseStatus(event, status)
    setResponseHeader(event, 'Content-Type', 'text/html; charset=utf-8')
    return refusalPage(status)
  }
  return sendRedirect(event, '/contact#sent', 303)
})

/** Keeps the message for the admin and tells DK by email. */
async function receive(event: H3Event, body: unknown) {
  const input = parseContact(body)
  if (!input) throw createError({ statusCode: 400, statusMessage: 'Invalid contact fields' })
  const spam = looksAutomatic(body)

  enforceLimit(event, limit, 'Too many messages')

  const store = () => useDb().insert(contactSubmissions).values({
    ...input,
    subject: (spam ? '[Possible spam] ' : '') + (input.subject || '(no subject)'),
    isRead: false,
    createdAt: new Date(),
  })
  // A suspicious message is kept for the admin, but it does not send an email.
  await deliver(store, async stored => !spam && await sendEmail(input, stored))
}

/** Whether the email service has accepted the message. */
async function sendEmail(input: ContactMessage, stored: boolean) {
  const config = useRuntimeConfig()
  if (!config.resendApiKey) return false
  let waiting: ReturnType<typeof setTimeout> | undefined
  try {
    const resend = new Resend(config.resendApiKey)
    // Normally the message is saved already, so the visitor does not wait for a slow email service.
    const result = await Promise.race([
      resend.emails.send(contactNotification(input, config.contactRecipientEmail, stored)),
      new Promise<never>((_, reject) => { waiting = setTimeout(reject, 6000) }),
    ])
    if (result.error) console.error('Contact email rejected:', result.error.name)
    return !result.error
  } catch {
    console.error('Contact email not delivered')
    return false
  } finally { clearTimeout(waiting) }
}
