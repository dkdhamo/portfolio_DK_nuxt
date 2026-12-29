# Portfolio of Dhamodhara Kannan (DK)

Full-stack software engineer in Chennai. Live at **[www.dkthecoder.online](https://www.dkthecoder.online)**

[![The homepage: my DK mark as a 3D model on a round plate](public/img/share/home.jpg)](https://www.dkthecoder.online)

On this site the visitor is a request. You type a question and the assistant answers it from the texts of this site. Scrolling carries your request through 3D scenes. Each scene shows one result from my work: a search that grew from 4,096 to about 2 million values, event workers that stop and recover, an exam with 2,000 people online at once.

## What is inside

- **3D that explains something.** The scenes run small simulations written in TypeScript. The page, the 3D and the tests share the same classes. Everything also works with ordinary buttons, without WebGL and with reduced motion.
- **Light first, 3D second.** Pages are rendered on the server and complete without JavaScript. The 3D engine loads afterwards, and one graphics context draws every small scene.
- **Edited without code.** An admin panel manages every text, project, picture, colour and scene, with drafts, a live preview and earlier versions to go back to.
- **Safe by default.** Sign-in is checked on the server for every admin route. Input is validated, uploads are measured and re-encoded, forms have rate limits, and the content security policy allows only the site's own scripts.
- **Statistics without cookies.** Visits are counted on the site's own database, without storing an IP address.
- **Tested.** Unit tests cover the rules and simulations. Browser tests run in Chrome, Firefox and WebKit, on desktop, tablet and phone sizes.

## Stack

| Part | Used for |
|---|---|
| Nuxt 4, Vue 3, TypeScript | Pages and server routes |
| three.js | 3D scenes |
| Turso (libSQL) with Drizzle ORM | Content, messages and statistics |
| GitHub OAuth (nuxt-auth-utils) | Admin sign-in |
| Resend | Email from the contact form |
| Vercel | Hosting, with pages cached for a minute |

The rest of this file explains how to run and change the project. [How the site is built](#how-the-site-is-built) describes the code.

---

## Setup (one-time before first deploy)

### 1. Copy environment variables
```bash
cp .env.example .env
```
Fill in all values in `.env` (see comments inside).

### 2. Create Turso database
```bash
# Install Turso CLI (if not installed)
curl -sSfL https://get.tur.so/install.sh | bash

# Login
turso auth login

# Create database
turso db create portfolio-dk

# Get credentials
turso db show portfolio-dk   # → copy the URL
turso db tokens create portfolio-dk  # → copy the token
```
Paste both into `.env` as `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`.

### 3. Create GitHub OAuth App
1. Go to [github.com/settings/developers](https://github.com/settings/developers) → **OAuth Apps** → **New OAuth App**
2. Set:
   - **Homepage URL**: `https://your-domain.com` (or `http://localhost:3000` for local dev)
   - **Authorization callback URL**: `https://your-domain.com/auth/github`
3. Copy **Client ID** and **Client Secret** → paste into `.env`
4. Set `ADMIN_GITHUB_LOGIN` to **your exact GitHub username**

### 4. Create Resend account
1. Go to [resend.com](https://resend.com) → create free account
2. Create an API key → paste as `RESEND_API_KEY`
3. Set `CONTACT_RECIPIENT_EMAIL` to your email

### 5. Push database schema
```bash
npm run db:push
```

### 6. Manage portfolio content

Use the authenticated admin panel for existing databases. Sample initialization
only works on an empty local file and never reads a remote connection string.

### 7. Run locally
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000)

---

## Deploy to Vercel

### Option A: Vercel Dashboard (recommended)
1. Push this repo to GitHub
2. Go to [vercel.com](https://vercel.com) → Import repository
3. Add all environment variables from `.env` in Vercel project settings
4. Deploy!

### Option B: Vercel CLI
```bash
npm i -g vercel
vercel --prod
```

### Server location
The server functions run in Mumbai (`bom1`), next to the database. `nitro.vercel.functions.regions` in `nuxt.config.ts` sets it. Without that line Vercel uses Washington, and every question to the database travels around the world. If you move the Turso database, choose the region next to it. Vercel serves the cached pages from a location near each visitor in any case.

### When the database or a connection fails
- A public page never leaves out content. `needs()` in `app/composables/useContent.ts` answers with status 503 instead. Vercel then keeps the complete page it has and tries again after 30 seconds. With status 200 it would keep the incomplete one.
- `ask()` in `server/database/client.ts` asks a second time when the connection to Turso breaks, and gives up after 8 seconds.
- A message from the contact form is saved and sent by email. It has arrived when one of the two worked. When both fail, the visitor can send the text with their own email app.
- Without a connection a visitor keeps the page they are reading, and pages they had open before open again complete (`app/plugins/offline.client.ts`).

### When a visitor comes back
Phones and laptops close tabs in the background to save memory, and load them again when the visitor returns.
- The page opens at the same line. Chrome needs two things for that: public pages without the header `cross-origin-opener-policy` (`nuxt.config.ts` sets it only for the admin panel), and `history.scrollRestoration = 'auto'` while the page is in the background (`app/plugins/scroll.client.ts`).
- After a reload or Back, the old place counts, not the section in the address (the early script in `app/layouts/default.vue`).
- A half-written message stays in the session storage of the tab until it is sent (`app/pages/contact.vue`).

### Custom Domain
In Vercel project → **Settings** → **Domains** → add your domain.  
Then update the GitHub OAuth App callback URL to `https://your-domain.com/auth/github`.

---

## Admin panel

Open `/admin` and sign in with GitHub. Only the account in `ADMIN_GITHUB_LOGIN` is accepted.

| Page | What you can do |
|------|----------------|
| Site editor | Order and visibility of every section, all headings and buttons, homepage stops and their numbers, colours, 3D settings, extra links, search title and description per page. Each publish is a revision you can load again |
| Profile | Name, role, bio, portrait, contact details, LinkedIn, GitHub, selected impact. The second email is only a reserve: visitors get it when the public one is empty |
| Skills, Experience | Add, edit, reorder, hide, delete |
| Projects | Add, edit, reorder, hide, delete. Case study text, cover, gallery, category, 3D model, walkthrough, sharing |
| Resume | Upload a PDF, switch between uploads, or use a link |
| Media library | Upload, describe and delete images. An image in use cannot be deleted |
| Messages | Read, reply, mark, delete |
| Analytics, Activity | Visits and clicks, and a history of admin changes |

**Preview** shows unsaved edits on the real page, on desktop and phone width. Published pages are cached for up to a minute. Uploaded files are public immediately.

### Database updates

All files in `migrations/` add tables only and can run more than once, except the `content-*.sql` files, which edit content and need your review first.

| File | Needed for |
|------|-----------|
| `homepage.sql` | Site editor |
| `studio.sql` | Drafts, media library, project walkthroughs, activity |
| `studio-library.sql` | Hiding skills, experience and highlights, and resume uploads |

Back up the database before running them. The site keeps working while one is missing, and the admin names the file to run.

---

## Development Commands
```bash
npm run dev          # Start dev server
npm run build        # Build for production
npm run db:push      # Sync schema to Turso
npm run db:seed:local  # Initialize an empty local content database
npm run db:studio    # Open Drizzle Studio (DB GUI)
```

---

### Project scenes on the homepage

Every published project has a 3D scene, built from its model and its three walkthrough parts (both edited in Projects). Site editor > Project scenes on the homepage chooses which ones visitors see and in which order. `shared/scenes.ts` holds the rules. After changing a built-in scene, run `node scripts/posters.mjs http://localhost:3000 project-` to redraw its still picture.

## Colours

Choose them in Site editor > Colours. `shared/site.ts` holds the defaults and refuses combinations that are hard to read. `app/utils/skies.ts` works out every other colour from those two, and the layout sets them as CSS variables that the pages and the 3D read. The still pictures in `public/img/stills` are neutral, and the browser colours them: each file holds the scene and, below it, a mark of the parts in the accent colour. The browser tab icon, the home screen icons and the install file come from `server/routes`, which draw the logo in `shared/mark.ts` with the published colours. Only the pictures for shared links keep their colours until `scripts/share.mjs` runs again.

---

## Adding a case study

Each project is a case study. Beyond the title and images, fill in:

| Field | What it is |
|-------|-----------|
| `slug` | URL segment — `/portfolio/<slug>` |
| `summary` | One line, shown on the work index card |
| `problem` | What was broken, slow, or missing before |
| `approach` | The design decisions and what you shipped |
| `outcome` | The result — lead with a number where you have one |

Projects with an empty `summary` or `outcome` are flagged in the project list.

You can change the `slug` of a published project. Its old address then leads to the new one, the homepage follows, and the project keeps its built-in model, category and walkthrough. If another project takes the old name, the address belongs to that project.

Backend and tooling projects with no UI to screenshot use hand-drawn SVG covers in
`public/img/projects/`. `AppProjectImage` serves those directly, since Vercel's image
optimiser rejects SVG; raster screenshots still go through `@nuxt/image`.

---

## Local database

Keep `db:push` away from remote data during local work. Use a separate
`.env.local` containing `TURSO_DATABASE_URL=file:.data/local.db` and a unique
local session password. Leave cloud credentials and email keys unset.
`db:push:local` targets the local schema. `db:seed:local` initializes empty
content tables in one transaction. It refuses existing records. The old
`db:seed` command fails closed. Back up any existing file before changing it.

Run `npm run dev:local -- --host 127.0.0.1 --port 3012` and open
`http://127.0.0.1:3012/admin`. For automatic local access, put
`LOCAL_ADMIN_LOGIN=true` in the ignored `.env.local` alongside the local
database and session settings. Restart Nuxt after changing this setting.
The development server checks the actual incoming connection before Nitro
proxies it. Keep this server on loopback and do not share it via a tunnel.
Production builds always require owner sign-in.
GitHub login is the default. Optional `LOCAL_ADMIN_LOGIN=true` only works
in development with a direct loopback request, the exact local database
and no database token or email key. Clear the local session and rotate the
local session password when turning off this shortcut.

After every change in `server/` or `shared/` the development server stops its worker and starts a new one.
`nuxt.config.ts` keeps the local database module loaded for that, and `server/plugins/database.ts` closes
the database first. Without them the server crashes after some changes (exit code 139, also with Node 24).

## Contact form

The JSON request limit is 32 KiB. Shared form checks live in `shared/contact.ts`.
The API allows five valid submissions per IP address per ten minutes per
process. A restart resets this counter. Use a shared platform rule if you
need a global quota across serverless instances. Notifications are plain
text and failures are logged separately after saving the message. The visitor
waits at most six seconds for the email service, because the message is saved
before that.

The form also works before the page's scripts have loaded, and without them.
The browser then sends it by itself, and `server/utils/contact.ts` accepts that
only from this site.

---

## Analytics

Self-hosted, first-party, and cookie-free. Nothing here asks the visitor for a
permission prompt, and nothing here is shared with a third party.

**What is recorded**, per page view or tracked click:

| Source | Fields |
|--------|--------|
| Request headers | country, region, city (CDN-resolved), referrer |
| User-Agent | browser + major version, OS, device type |
| Page JavaScript | screen and viewport size, pixel ratio, language, timezone, light/dark preference, connection type, CPU cores, device memory, touch points, real page load time |
| URL | path, `utm_source` / `utm_medium` / `utm_campaign` |

A page counts once each time it is opened. A jump inside a page and a filter on
the projects page are not new views. The first view waits for the page to load,
so it knows the real load time. Only that first view names the site the visitor
came from. Later views name the page before them, and the admin list leaves the
site's own pages out. A link that you share as `https://your-domain.com/?utm_source=resume`
is listed under `resume`, wherever it was opened. Without such a tag, the site that
led here counts, and then the app that opened the page. A site, its short links and
its app have one name (`shared/activity.ts`). Days and times in the admin follow
Indian time (`shared/time.ts`), wherever the server runs.

Your own visits do not count while you are signed in to the admin. To see your own
visit in the list, open the site in a private window.

**What is deliberately not recorded:** no cookie is set, no raw IP is stored,
and nothing that needs a browser permission (GPS location, camera, microphone,
clipboard, notifications) is touched.

Daily visitors are counted with `visitorHash` — a salted SHA-256 of
IP + User-Agent + the current date in India. Because the date is part of the input,
the hash changes daily and cannot be used to follow anyone between days. Someone
who comes back on three days therefore counts three times. This
is the Plausible/Fathom approach and is what keeps the setup consent-exempt
under most EU readings; storing a raw IP or a persistent cookie would not be.

Set `ANALYTICS_SALT` in the environment (see `.env.example`). Changing it
resets the visitor counts but is otherwise harmless.

Bots are filtered by User-Agent, `/admin` is never recorded, and events older
than 180 days are pruned opportunistically on write.

### Tracking a new link

Clicks are auto-classified: outbound links, `mailto:`, `tel:`, and PDF/CV
downloads are picked up with no markup. For anything else, add `data-track`:

```html
<NuxtLink to="/contact" data-track="cta_get_in_touch">Get in touch</NuxtLink>
```

The value is stored verbatim as the event `target` and grouped under
"Clicked links" in the dashboard.

---

## SEO

Canonical host is **`https://www.dkthecoder.online`**. The apex domain
308-redirects to `www`, so canonicals, `og:url`, JSON-LD `url` and the sitemap
must all name the `www` host — pointing them at the apex makes a crawler
follow a canonical into a redirect and splits ranking signals across two URLs
for the same page. `app/utils/seo.ts` holds `SITE_URL`; `site.url` in
`nuxt.config.ts` drives the sitemap. Change both together if the domain moves.

Per-page metadata and structured data live in `app/utils/seo.ts`
(auto-imported). Each page gets a unique title, a description trimmed to ~155
characters, full Open Graph/Twitter tags, a canonical, and JSON-LD:

| Page | Schema |
|------|--------|
| `/` | `Person` + `WebSite` |
| `/about` | `ProfilePage` wrapping `Person` + `BreadcrumbList` |
| `/portfolio` | `CollectionPage` + `ItemList` + `BreadcrumbList` |
| `/portfolio/<slug>` | `CreativeWork` + `BreadcrumbList` |
| `/contact` | `ContactPage` + `BreadcrumbList` |

The `Person` node is assembled from the database, not hardcoded — `knowsAbout`
comes from the skills table, `worksFor` and `alumniOf` from the most recent
work and education rows. Editing content in `/admin` keeps the structured data
accurate automatically.

Everything references one entity via `@id` (`<SITE_URL>/#person`), so each page
reinforces the same Person rather than describing a new one. `alternateName`
carries the name variants people actually search for (`DK`, `dkthecoder`, …),
which is what connects those queries to this person.

**Note on `<meta name="keywords">`:** it was removed. Google has ignored it
since 2009 and Bing treats it as a spam signal. Keyword coverage now lives in
titles, descriptions, headings, body copy and structured data, which are the
things that actually get read.

## How the site is built

The visitor is a request that travels through 3D stops, each showing one result from the profile.

- `shared/journey.ts` holds the text and numbers of the stops, and `shared/sims.ts` the small simulations. The page, the 3D and the tests all use the same classes.
- `app/world/` is the 3D engine: `world.ts` for the homepage, `viewer.ts` for small scenes on other pages (one graphics context, copied to each canvas), `stations.ts`, `models.ts` and `scenery.ts` for the objects.
- `shared/retrieval.ts` finds the sample document that answers a typed question, and `shared/answers.ts` answers questions about DK. Both only quote text of this site and say nothing when a word of the question is unknown. `tests/answers.test.ts` lists questions that must and must not get an answer. The lists of words at the top of `shared/answers.ts` decide what is understood: add a word there when visitors use one that is missing, and a line to the test. Names of skills, groups, employers and projects come from the admin and need no code.
- `app/composables/useEarlyText.ts` keeps what a visitor types before the scripts of a page arrive.
- `server/middleware/lowercase.ts` leads addresses with capital letters, such as `/About`, to the page.
- `app/world/tags.ts` keeps the name tags of a scene from covering each other.
- `shared/career.ts` works out the years of experience, the present employer and the points of each job from the experience entries.
- `app/composables/use3D.ts` decides when 3D may start. Pages are complete without it. It waits for the first input, respects the visitor's switch, data saver, weak computers and reduced motion. On the homepage Nuxt fetches the engine ahead in a quiet moment, and only where 3D may start. Every new scene, and every stop the visitor reaches on the homepage, is on trial for three seconds: if the browser hangs, crashes or cannot draw in that time, later pages open without 3D for a day, and the switch still starts it. If the browser takes 3D away, as phones do in the background, the homepage starts it again and small scenes keep their last picture until it returns.
- `SceneView.vue` shows one small scene from `scenery.ts` (the skill layers on About, the envelope on Contact). `useView.ts` handles starting, dragging and picking for every small scene.
- Browsers draw a page before all of it has arrived. Where a picture stands above words that come earlier in the page, a `::before` box keeps its place free, so nothing jumps. `app/app.vue` keeps Nuxt's announcer for screen readers outside the layout for the same reason.
- `app/assets/css/style.css` is a short shared base. Each page keeps its own styles, and Bootstrap loads only in `/admin`.
- After changing a scene run `npm run dev:local` and then `node scripts/posters.mjs http://localhost:3000` to refresh the still pictures. Pictures whose names end in `-phone` are for the band above the text on phones and tablets, with labels that stay readable there. `node scripts/share.mjs http://localhost:3000` refreshes the pictures shown when someone shares a link.
- Still pictures of the career, the search and the exam contain employers and numbers: `drawnSteps` and `defaultWorld` in `shared/journey.ts`. Once the admin holds other ones, the page shows the `-plain` pictures without them, and a project whose parts changed shows its model. Update the two constants and draw again to get the names back.
- `shared/architecture.ts` holds the default walkthrough of each project. Use fictional examples and keep employer details out.

## Local regression checks

Run `npm ci` and `npm test` with Node 24. The database tests use temporary or in-memory SQLite data.

`overrides` in `package.json` raises `tar`, `minimatch` and `esbuild` inside the build tools of Nuxt and Drizzle to versions without known security problems. After an update of Nuxt or Drizzle, remove an entry, run `npm install` and `npm audit`, and leave it out if the audit stays at 0.

For browser checks, start the local preview with the sample MCP and RAG projects, email disabled and a local database. Install Chromium with `npx playwright-core install chromium` or set `CHROME_PATH` to an installed Chrome executable. Run `npm run test:browser`. The default preview is http://127.0.0.1:3011. Set `PORTFOLIO_URL` for another local port.

`outage.test.mjs` starts the built site by itself, with a database that takes no calls, so it needs a build for Node: `npx nuxt build --preset node-server`.

The suite blocks external requests, skips analytics and expects a signed-out preview built from the sample projects. Contact form success is simulated, so nothing is sent or stored. `npm run test:engines` checks Firefox and WebKit when Playwright has them installed.

Scores vary with machine load. Compare the median of three Lighthouse runs, for phone and desktop separately.
