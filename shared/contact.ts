export const contactLimits = { name: 100, email: 254, subject: 160, message: 5000 } as const
/** The admin shows this many messages, newest first. */
export const messageLimit = 200
export type ContactField = keyof typeof contactLimits
export type ContactMessage = Record<ContactField, string>

export function contactError(field: ContactField, raw: unknown): string {
  if (typeof raw !== 'string') return 'Expected text.'
  const value = raw.trim()
  if (value.length > contactLimits[field]) return 'Maximum length is ' + contactLimits[field] + ' characters.'
  if (field !== 'message' && /[\r\n]/.test(raw)) return 'Enter a single line.'
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(raw)) return 'Remove control characters.'
  if (field === 'name' && value.length < 2) return 'Name must be at least 2 characters.'
  if (field === 'message' && value.length < 10) return 'Message must be at least 10 characters.'
  if (field === 'email') {
    const [local, domain, extra] = value.split('@')
    if (!local || !domain || extra !== undefined || local.length > 64 ||
        !/^[a-z0-9.!#$%&'*+/=?^_{|}~-]+$/i.test(local) || /^\.+|\.\.|\.$/.test(local) ||
        !domain.includes('.') || domain.split('.').some(label => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label))) {
      return 'Please enter a valid email address.'
    }
  }
  return ''
}

export function parseContact(body: unknown): ContactMessage | null {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null
  const { name, email, subject = '', message } = body as Record<string, unknown>
  if (typeof name !== 'string' || typeof email !== 'string' ||
      typeof subject !== 'string' || typeof message !== 'string') return null
  if (contactError('name', name) || contactError('email', email) ||
      contactError('subject', subject) || contactError('message', message)) return null

  return {
    name: name.trim(),
    email: email.trim(),
    subject: subject.trim(),
    message: message.trim(),
  }
}

/** True when the hidden field is filled in. People cannot see it, robots fill it like any other. */
export function looksAutomatic(body: unknown): boolean {
  const website = (body as { website?: unknown } | null)?.website
  return typeof website === 'string' ? !!website.trim() : website !== undefined
}
