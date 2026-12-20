import type { IncomingHttpHeaders } from 'node:http'

const loopback = new Set(['127.0.0.1','::1','::ffff:127.0.0.1'])

export function directLocalRequest(socket: {localAddress?:string; remoteAddress?:string}, headers:IncomingHttpHeaders) {
  if (!loopback.has(socket.localAddress ?? '') || !loopback.has(socket.remoteAddress ?? '')) return false
  if (!/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(headers.host ?? '')) return false
  if (Object.keys(headers).some(key => key === 'forwarded' || key.startsWith('x-forwarded-'))) return false
  const site = headers['sec-fetch-site']
  return (!site || site === 'none' || site === 'same-origin') &&
    (!headers.origin || headers.origin === 'http://' + headers.host || headers.origin === 'https://' + headers.host)
}