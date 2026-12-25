import { Resend } from 'resend'
import { looksAutomatic, parseContact } from '../../shared/contact'
import { useDb } from '../database/client'
import { contactSubmissions } from '../database/schema'
import { contactNotification, createContactLimiter, readContactBody } from '../utils/contact'

const limit = createContactLimiter()

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store')
  const body = await readContactBody(event)
  const input = parseContact(body)
  if (!input) throw createError({ statusCode: 400, statusMessage: 'Invalid contact fields' })
  const spam = looksAutomatic(body)

  enforceLimit(event, limit, 'Too many messages')

  await useDb().insert(contactSubmissions).values({
    ...input,
    subject: (spam ? '[Possible spam] ' : '') + (input.subject || '(no subject)'),
    isRead: false,
    createdAt: new Date(),
  })

  const config = useRuntimeConfig()
  // A suspicious message is kept for the admin, but it does not send an email.
  if (config.resendApiKey && !spam) {
    try {
      const resend = new Resend(config.resendApiKey)
      const result = await resend.emails.send(contactNotification(input, config.contactRecipientEmail))
      if (result.error) console.error('Contact saved but notification rejected:', result.error.name)
    } catch {
      console.error('Contact saved but notification delivery failed')
    }
  }

  return { success: true }
})
