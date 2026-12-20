# DK Portfolio – Nuxt 4

Full-stack personal portfolio with an admin panel, backed by a SQLite cloud database.
Work is presented as case studies at `/portfolio/<slug>` rather than a plain image gallery.

## Stack
- **Nuxt 4** – Framework  
- **Turso** (libSQL/SQLite) – Free cloud database  
- **Drizzle ORM** – Database schema & queries  
- **nuxt-auth-utils** – GitHub OAuth admin login  
- **Resend** – Contact form emails  
- **Vercel** – Hosting  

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

### Custom Domain
In Vercel project → **Settings** → **Domains** → add your domain.  
Then update the GitHub OAuth App callback URL to `https://your-domain.com/auth/github`.

---

## Admin Panel

Visit `/admin` → Login with GitHub (only your GitHub account is allowed).

| Page | What you can do |
|------|----------------|
| `/admin/personal` | Edit name, bio, current role, focus, contact details, links, and the "Selected impact" metrics |
| `/admin/skills` | Add, edit, delete, reorder skills — `category` groups them on the About page |
| `/admin/experience` | Add, edit, delete experience/education timeline entries |
| `/admin/projects` | Add, edit, delete case studies (slug, summary, problem / what I built / outcome, gallery) |
| `/admin/resume` | Update CV/resume download URL |
| `/admin/contacts` | Read contact form submissions |
| `/admin/analytics` | Daily visits/clicks, traffic sources, devices, and a raw event log |

---

## Update Resume PDF
To update the resume PDF:
1. Go to `/admin/resume`
2. Paste a new URL (Google Drive, Dropbox, or upload a new PDF to `public/assets/resume/`)
3. Click Save — the "Download CV" button on the About page updates immediately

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

## Theming

The accent colour is a single CSS custom property in `app/assets/css/style.css`:

```css
:root { --accent: #fa5b0f; }
```

The runtime style switcher and its ten skin stylesheets were removed — change the
token to restyle the site.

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

Projects with an empty `summary` or `outcome` are flagged in `/admin/projects`,
because the index card looks empty without them.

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

## Contact form

The JSON request limit is 32 KiB. Shared form checks live in `shared/contact.ts`.
The API allows five valid submissions per IP address per ten minutes per
process. A restart resets this counter. Use a shared platform rule if you
need a global quota across serverless instances. Notifications are plain
text and failures are logged separately after saving the message.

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

**What is deliberately not recorded:** no cookie is set, no raw IP is stored,
and nothing that needs a browser permission (GPS location, camera, microphone,
clipboard, notifications) is touched.

Unique visitors are counted with `visitorHash` — a salted SHA-256 of
IP + User-Agent + the current UTC date. Because the date is part of the input,
the hash changes daily and cannot be used to follow anyone between days. This
is the Plausible/Fathom approach and is what keeps the setup consent-exempt
under most EU readings; storing a raw IP or a persistent cookie would not be.

Set `ANALYTICS_SALT` in the environment (see `.env.example`). Changing it
resets unique-visitor counts but is otherwise harmless.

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

## Portfolio redesign after Phase 16

The public layout owns the content measure, focus styles, reduced motion rules and shared palette. Keep the admin layout separate. The name, role and focus sentence still use personal content with the existing fallback. The technology list and anonymized impact summaries are editorial copy in the home components. Review them separately when updating the CMS.

- The header exposes the resume directly on narrow screens. Keep the same URL resolver on About.
- Project category filters travel to a case study as a query parameter. Canonical URLs stay on the original project paths.
- HomeAppliedAI keeps the illustrative example and native steps in server-rendered HTML. RetrievalInstrument starts with an SVG. It imports the WebGL 2 renderer from app/utils/instrument.ts only when the canvas enters view. No model service or employer system receives these questions.
- The encoder, index and answer drum share one vertex buffer and shader pair. The mesh uses 48, 72 or 96 angular segments. Check the canvas data-quality attribute for the chosen profile. The low profile skips multisampling and grain, caps density at 1 and schedules draws at about 30 Hz during interaction. Balanced and high cap density at 1.5 and 2.
- Check all three steps, horizontal drag, native vertical scrolling, keyboard rotation, Expand and Reset. In reduced motion the camera should settle immediately. Disable WebGL to verify the illustration and explanation remain usable. After navigation away, the observer, frame request, program and buffer should be released.
- Test keyboard navigation, touch, reduced motion and the no-script fallback. Check 320px, 768px and 1440px at normal zoom as well as enlarged text. Use a local fixture with outgoing email disabled. Keep browser captures and local reports outside the build and repository.
- No new runtime packages are required. With the documented local environment, run `npm test` and `npm run build` before review.

## Local regression checks

Run `npm ci` and `npm test` with Node 24. The database tests use temporary or in-memory SQLite data.

For browser checks, start the local preview with the sample MCP and RAG projects, email disabled and a local database. Install Chromium with `npx playwright-core install chromium` or set `CHROME_PATH` to an installed Chrome executable. Run `npm run test:browser`. The default preview is http://127.0.0.1:3011. Set `PORTFOLIO_URL` for another local port.

The suite blocks external requests, skips analytics and checks keyboard search, WebGL controls, server-rendered metadata, script-free navigation and the build example. The retrieval example ranks three fixed passages in the browser using binary word vectors. It quotes the best match or reports no matching passage.

## Homepage publishing

Apply `migrations/homepage.sql` to the intended SQLite database before using the editor. It adds one empty table and leaves existing data unchanged. The public page uses the bundled copy until the first publish. The editor at `/admin/home` requires the configured GitHub owner. The local production preview does not enable automatic admin sign-in.

The editor supports three featured technologies, three impact stories, two AI projects, four expertise groups, three search passages and three illustrative build responses. These counts match the layout and 3D controls. Sections can be hidden or reordered. Hiding content is a presentation setting. The public API still returns the published content, so keep all entries public-safe.

Each publish appends a revision and checks the previously loaded revision number. The editor lists the latest ten. Loading one replaces the editor draft. Publish again to make that version current. An older open tab must reload after a conflicting publish. Copy unsaved edits before reloading. The preview shows the text and order. Public page caches may take a minute to reflect edits.

The browser tests expect a signed-out local preview. Contact form success is simulated in the browser to avoid sending email or inserting messages.

## Project walkthroughs and sharing

The five project walkthroughs map slugs to three stages in `shared/architecture.ts`. Each stage selects a model from `app/utils/scene.ts`. The canvas uses an orthographic projection. It redraws on interaction and resize, and suspends off screen. All three stage descriptions render on the server for script-free browsing. The build example and retrieval demonstration run on local sample data.

Use **Homepage → Search and sharing** to override the homepage title, description or social card. The image must be a local path to an existing PNG, JPEG or WebP. The default card is `public/img/dk-share.png` and its editable source is `scripts/share-card.svg`. Existing homepage revisions continue to work without these optional fields.

For the full browser suite use the five sample projects with default build and search examples. Run tests against the isolated local preview with no real mail service configured. Local scores vary with machine load. Compare the median of three runs for mobile and desktop separately.

## Guided project tour

Use the homepage tour to open the interactive viewer. It requests the public project list only when opened and only includes published projects with a matching walkthrough definition. The project gallery uses a static workflow as its fallback. A project detail page exposes the stage descriptions without JavaScript.

Each walkthrough in `shared/architecture.ts` has a short design consideration and an ordered example trace. Stage indices are zero-based and may repeat when a response travels back to the caller. The examples are teaching aids. Keep identifiers fictional and avoid private data or production metrics. The trace text and diagrams are maintained in code, while the build records and project descriptions use the existing editors.

## Portfolio editor

Apply migrations/homepage.sql and migrations/studio.sql to a backed-up local database before editing. Both can be repeated. Keep test data separate from production. Use the configured GitHub owner account for admin access.

- Homepage supports private drafts, public revisions, section order, visibility, variable entries and sharing metadata. Retrieval uses three source passages.
- Projects start hidden. Save a private draft to keep changes out of public queries. The project editor can customize three architecture stages and their playback, disable the walkthrough, and set search and sharing metadata. Editing a project saves its previous values as a private copy. Loading a copy changes the form until you save. The editor lists the most recent twelve copies per item.
- Uploaded media is public immediately. Upload only approved assets. The server converts a single JPEG, PNG or WebP to WebP. Copy its path into the corresponding field. Uploaded assets are separate from draft history.
- Activity records successful authenticated writes with the account, route and time. It is a best-effort history. In-process write throttling applies per running instance.
- Keep employer outcomes anonymous. Review all metrics before publication. Use only fictional input in walkthroughs.

### Local recovery drill

With Node 24 from the project directory, run `node scripts/local-backup.mjs backup before-edit` for .data/local.db. Store backups securely outside source control. Run `node scripts/local-backup.mjs restore before-edit` to verify a separate .data/restored-before-edit.db. Both commands reject existing destination files and check SQLite integrity and foreign keys. Inspect the recovered file separately. These commands do not connect to Turso.

Run `npm test` for unit, migration and recovery tests. With the local preview running, use `npm run test:browser` and `npm run test:engines` for browser coverage. Firefox and WebKit require the matching Playwright binaries.

### Site layout controls

Open **Site editor** and choose an area in **Page layout**. Arrows rearrange blocks in reading order for all screen sizes. Checkboxes hide optional blocks. Hidden elements are still public data. Fixed navigation destinations, required contact fields and core content remain available. Use the record editors for individual project content, skills, experience and their sort order. Project cards and case studies share common layouts. The content outline is a text preview.

The layout and shared copy are saved in the existing homepage revision, with a fallback for older records. Private drafts are separate. Publishing checks the revision number to detect concurrent editing. To undo a publication, open Recent revisions, load the desired revision and republish. No database schema change is needed if the homepage and studio migrations are already installed.
