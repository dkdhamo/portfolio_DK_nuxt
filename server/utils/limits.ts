import { createError, getRequestHeader, getRequestIP, setResponseHeader, type H3Event } from 'h3'

// Bounded, per-process counters. Good enough to blunt bursts on one instance.
// Use a platform firewall rule if a quota must hold across every instance.
export function createLimiter(max: number, windowMs: number, capacity = 4096) {
  const buckets = new Map<string, { count: number; until: number }>()
  /** Returns 0 when allowed, otherwise the number of seconds to wait. */
  return (key: string, now = Date.now()) => {
    for (const [address, bucket] of buckets) {
      if (bucket.until > now) break
      buckets.delete(address)
    }
    const current = buckets.get(key)
    if (!current) {
      if (buckets.size >= capacity) return 60
      buckets.set(key, { count: 1, until: now + windowMs })
      return 0
    }
    if (current.count >= max) return Math.ceil((current.until - now) / 1000)
    current.count++
    return 0
  }
}

// Only Vercel's own header is trusted. A client can send any x-forwarded-for.
export function clientAddress(event: H3Event) {
  const forwarded = process.env.VERCEL === '1'
    ? getRequestHeader(event, 'x-vercel-forwarded-for')?.split(',')[0]?.trim()
    : undefined
  return forwarded || getRequestIP(event) || 'unknown'
}

export function enforceLimit(event: H3Event, limiter: ReturnType<typeof createLimiter>, message: string) {
  const retry = limiter(clientAddress(event))
  if (!retry) return
  setResponseHeader(event, 'Retry-After', retry)
  throw createError({ statusCode: 429, statusMessage: message })
}
