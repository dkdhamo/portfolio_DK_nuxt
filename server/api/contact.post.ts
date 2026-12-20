import { Resend } from 'resend'
import { parseContact } from '../../shared/contact'
import { useDb } from '../database/client'
import { contactSubmissions } from '../database/schema'
import { contactNotification, createContactLimiter, readContactBody } from '../utils/contact'

const limit = createContactLimiter()

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store')
  const input = parseContact(await readContactBody(event))
  if (!input) throw createError({ statusCode: 400, statusMessage: 'Invalid contact fields' })

  const forwarded = process.env.VERCEL === '1'
    ? getRequestHeader(event, 'x-vercel-forwarded-for')?.split(',')[0]?.trim()
    : undefined
  const retry = limit(forwarded || getRequestIP(event) || 'unknown')
  if (retry) {
    setResponseHeader(event, 'Retry-After', retry)
    throw createError({ statusCode: 429, statusMessage: 'Too many messages' })
  }

  await useDb().insert(contactSubmissions).values({
    ...input,
    subject: input.subject || '(no subject)',
    isRead: false,
    createdAt: new Date(),
  })

  const config = useRuntimeConfig()
  if (config.resendApiKey) {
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
