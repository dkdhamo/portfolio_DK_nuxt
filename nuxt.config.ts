import { defineEventHandler } from 'h3'
import { randomUUID } from 'node:crypto'
import { directLocalRequest } from './server/database/local-access'
import { formerResumes, guessedResumes } from './shared/resume'

// Nitro proxies dev requests to its worker. Verify the original socket before
// proxying and replace any client-provided marker with a per-run value.
const devEntry = defineEventHandler(({ node: { req } }) => {
  delete req.headers['x-dk-dev-entry']
  if (process.env.LOCAL_ADMIN_LOGIN !== 'true' || !process.env.DK_DEV_ENTRY) return
  if (!directLocalRequest(req.socket, req.headers)) return
  req.headers['x-dk-dev-entry'] = process.env.DK_DEV_ENTRY
})

/**
 * A page that Vercel keeps for a minute. Only the named parameters make a separate copy,
 * so a shared link with a tracking tag (utm_source, ref, fbclid) opens as fast as a plain one.
 */
const page = (...allowQuery: string[]) => ({ isr: { expiration: 60, allowQuery } })
/**
 * For pages that only the owner sees. The opener policy keeps windows of other sites away from them.
 * Public pages go without it, because with it Chrome forgets where the visitor was when it closes a resting tab to save memory.
 */
const adminHeaders = { 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex', 'x-frame-options': 'DENY', 'cross-origin-opener-policy': 'same-origin' }

export default defineNuxtConfig({
  devServerHandlers: [{ handler: devEntry }],
  hooks: {
    async 'nitro:config'(config) {
      if (!config.dev) return
      if (process.env.LOCAL_ADMIN_LOGIN === 'true') process.env.DK_DEV_ENTRY = randomUUID()
      // Keeps the database module loaded for as long as the server runs. Without this line it is
      // unloaded with every stopped worker while its own threads still run, and the server crashes.
      await import('@libsql/client')
    },
    // Visitors never need the back office, so their browsers do not fetch it ahead of time.
    'build:manifest'(manifest) {
      const isAdmin = (name: string) => /(?:pages|layouts|components)\/admin\b|useStudio/.test(name)
      const publicStyles = new Set(Object.entries(manifest).flatMap(([name, file]) => isAdmin(name) ? [] : file.css ?? []))
      for (const [name, file] of Object.entries(manifest)) {
        if (!isAdmin(name)) continue
        for (const item of [file, ...(file.css ?? []).filter(style => !publicStyles.has(style)).map(style => manifest[style])]) if (item) item.prefetch = false
      }
    },
  },
  compatibilityDate: '2025-01-01',
  future: { compatibilityVersion: 4 },
  // Cache component styles as compressed assets across page visits.
  features: { inlineStyles: false },
  // The first page brings its own data. The separate data file is only for moving between pages.
  experimental: { payloadExtraction: 'client' },

  vite: {
    optimizeDeps: { include: ['three', 'three/examples/jsm/geometries/RoundedBoxGeometry.js'] },
    // Browsers from spring 2022 on, for example iOS 15.4. Without this line, styles and scripts are written for the newest ones only,
    // and in older ones the layout falls apart and nothing answers.
    $client: { build: { target: ['chrome100', 'edge100', 'firefox100', 'safari15.4'] } },
  },

  // Required by @nuxtjs/sitemap v8 to generate absolute URLs
  site: {
    // Must match the host that actually serves: the apex 308-redirects to www.
    url: 'https://www.dkthecoder.online',
    name: 'Dhamodhara Kannan (DK)',
  },

  modules: [
    'nuxt-auth-utils',
    '@nuxt/image',
    ...(process.env.VERCEL ? ['@vercel/speed-insights'] : []),
    '@nuxtjs/sitemap',
  ],

  sitemap: {
    exclude: ['/admin', '/admin/**'],
    // Case-study pages come from the database
    sources: ['/api/__sitemap__/urls'],
    urls: [
      { loc: '/',          priority: 1.0, changefreq: 'monthly' },
      { loc: '/about',     priority: 0.9, changefreq: 'monthly' },
      { loc: '/portfolio', priority: 0.9, changefreq: 'weekly'  },
      { loc: '/contact',   priority: 0.7, changefreq: 'yearly'  },
    ],
  },

  css: [
    '~/assets/css/style.css',
  ],

  // @nuxt/image: quality + formats; Vercel provider auto-selected via nitro preset
  image: {
    quality: 80,
    format: ['webp', 'avif'],
    // The widths Vercel may make. The small ones are for portraits.
    screens: { tiny: 160, face: 240, xs: 320, half: 440, sm: 640, md: 768, lg: 1024, xl: 1280, xxl: 1536 },
  },

  app: {
    pageTransition: { name: 'page-fade', mode: 'out-in' },
    head: {
      htmlAttrs: { lang: 'en' },
      link: [
        // server/routes draws these in the colours of the published theme.
        { rel: 'icon', href: '/favicon.ico', sizes: '48x48' },
        { key: 'tab-icon', rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png', sizes: '180x180' },
        { rel: 'manifest', href: '/site.webmanifest' },
      ],
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'theme-color', content: '#101515' },
      ],
    },
  },

  // Only the admin asks who is signed in (app/middleware/admin-auth.global.ts). A public page is built once and kept for every visitor, so it must not know.
  auth: { loadStrategy: 'none' },

  runtimeConfig: {
    session: { password: '', maxAge: 28800, cookie: { httpOnly: true, sameSite: 'lax' } },
    tursoUrl: process.env.TURSO_DATABASE_URL,
    tursoToken: process.env.TURSO_AUTH_TOKEN,
    resendApiKey: process.env.RESEND_API_KEY,
    contactRecipientEmail: process.env.CONTACT_RECIPIENT_EMAIL || 'webtechians.dev@gmail.com',
    adminGithubLogin: process.env.ADMIN_GITHUB_LOGIN,
    // Secret input to the daily visitor hash. Without a stable secret, a
    // visitor hash could be recomputed from a guessed IP — with one, the
    // stored hashes are meaningless to anyone who doesn't hold this value.
    analyticsSalt: process.env.ANALYTICS_SALT,
  },

  nitro: {
    preset: 'vercel',
    // The functions run in Mumbai, next to the database. Vercel's default is Washington, and every question to the database crossed the ocean.
    vercel: { functions: { regions: ['bom1'] } },
    // Gzip + Brotli compress all public assets
    compressPublicAssets: { brotli: true, gzip: true },
    routeRules: {
      '/**': { headers: {
        'x-content-type-options': 'nosniff',
        'x-frame-options': 'SAMEORIGIN',
        'referrer-policy': 'strict-origin-when-cross-origin',
        'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
      } },
      // Long-lived cache for all static assets (hashed filenames mean safe to cache forever)
      '/css/**':   { headers: { 'cache-control': 'public, max-age=31536000, immutable' } },
      '/fonts/**': { headers: { 'cache-control': 'public, max-age=31536000, immutable' } },
      '/img/**':   { headers: { 'cache-control': 'public, max-age=31536000, immutable' } },
      // These are drawn again under the same names when a scene or the theme changes.
      '/img/stills/**': { headers: { 'cache-control': 'public, max-age=86400' } },
      '/img/share/**': { headers: { 'cache-control': 'public, max-age=86400' } },
      '/js/**':    { headers: { 'cache-control': 'public, max-age=31536000, immutable' } },
      // API routes: short cache, revalidate in background
      '/api/**':   { headers: { 'cache-control': 'public, s-maxage=60, stale-while-revalidate=600' } },
      // Editable content is read back by the admin panel right after saving —
      // a shared CDN cache would show stale data for up to 10 minutes.
      '/api/content/**': { headers: { 'cache-control': 'no-store' } },
      // Admin API routes are per-session and must never be cached/shared via the CDN
      '/api/_auth/**': { headers: { 'cache-control': 'private, no-store' } },
      '/auth/**': { headers: { 'cache-control': 'private, no-store' } },
      '/admin': { headers: adminHeaders },
      '/admin/**': { headers: adminHeaders },
      '/api/admin/**': { headers: { 'cache-control': 'private, no-store' } },
      // Every hit is a distinct write — a cached response would silently
      // swallow events.
      '/api/contact': { headers: { 'cache-control': 'no-store' } },
      '/api/track': { headers: { 'cache-control': 'no-store' } },

      // Public pages: ISR on Vercel. Every request currently re-queries Turso
      // (personal_info/highlights/skills/experience/projects) even though the
      // content only changes when the admin panel is used — serve the cached
      // render instead and regenerate at most once a minute, so a visitor's
      // TTFB doesn't depend on a database round trip. An edit in /admin can
      // take up to ~60s to appear on the live pages as a result; /admin itself
      // is untouched by this and always renders fresh.
      '/':              page(),
      '/about':         page(),
      '/portfolio':     page('type'),
      '/portfolio/**':  page(),
      '/contact':       page(),

      // Addresses people guess, and resumes that were shared before.
      '/projects':      { redirect: { to: '/portfolio', statusCode: 308 } },
      '/projects/**':   { redirect: { to: '/portfolio/**', statusCode: 308 } },
      '/work':          { redirect: { to: '/portfolio', statusCode: 308 } },
      ...Object.fromEntries([...guessedResumes, ...formerResumes].map(old => [old, { redirect: { to: '/resume', statusCode: 307 as const } }])),
    },
  },
})
