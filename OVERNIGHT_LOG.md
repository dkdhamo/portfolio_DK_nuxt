# Overnight log

<!-- MORNING REPORT: kept current after every version -->
## Morning report

Work in progress. No version has been tagged yet.

---

## The concept: "You are the request"

DK's work is about what happens after someone presses Enter: search, event workers,
tests, developer tools. So the visitor *becomes a request*. They launch it from the
homepage, and scrolling carries it through 3D machines, each one demonstrating a real
result from DK's work. A trace bar (like a distributed trace) doubles as navigation and
times the visitor's real journey. It ends with a receipt and a way to reply.

Rules that keep it coherent:
1. **Orange means "the request" or "you can act on this".** Nothing else is orange.
2. **Every station answers one question** and has one obvious action.
3. **Text first.** The fact is readable without touching the 3D, and all 3D actions have a
   normal button. The world never blocks the resume, projects or contact links.
4. **Only real facts.** Simulations are labelled as simulations.

---

## Phase 1 audit (commit cb26976, before any change)

### Baseline numbers (local production build, live content, this laptop)

| Page | Device | Perf | A11y | Best pr. | SEO | LCP | TBT | CLS | Transfer |
|---|---|---|---|---|---|---|---|---|---|
| / | mobile | 99 | 100 | 100 | 100 | 1.8 s | 60 ms | 0 | 210 KB |
| / | desktop | 100 | 100 | 100 | 100 | 0.7 s | 10 ms | 0 | 227 KB |
| /portfolio | mobile | 89 | 100 | 100 | 100 | 1.8 s | 400 ms | 0 | 325 KB |
| /about | mobile | 98 | 100 | 100 | 100 | 1.8 s | 110 ms | 0 | 238 KB |
| /contact | mobile | 100 | 100 | 100 | 100 | 1.1 s | 70 ms | 0 | 199 KB |

Client JS (all routes): 392 KB, 157 KB gzip. CSS: 151 KB, 40 KB gzip.
Unit tests 28/28. Browser tests 17/18 (the homepage tour test already failed).

### P0: broken or wrong today
- [ ] **Admin > Resume cannot save.** The page sends the record's `id`; the server rejects unknown fields (400) and the page shows nothing.
- [ ] **Focus text cannot be edited unless shortened.** Live text is over the 180-character limit.
- [ ] Skills, experience, highlight and delete actions fail silently in the admin.
- [ ] **AR-VR case study shows a fashion-store screenshot** (Screenshot 668). This is live database content.
- [ ] **Job dates conflict.** Live site: Codingmart from Aug 2023. Resume and seed file: May 2024.
- [ ] **Java migration conflict.** Described as client work in the text, labelled "Learning exercise" in code. Not on the full-stack resume.
- [ ] Case study context labels ("Professional work", "Learning exercise") and categories are hardcoded per slug.

### 3D, scene by scene
| Scene | Meant to say | Understood by a first-time visitor? |
|---|---|---|
| Radial "retrieval instrument" (home) | Encode, match, quote | No. Beautiful, but it reads as a camera lens or turbine. Ring rotation does not explain search. Hidden in a side card. |
| Impact icons (home) | Events, diagnostics, search | No. Three tiny stacks of plates, decorative only. |
| Project covers and walkthroughs | System stages | Partly. Readable, but MCP and Java migration use the same terminal/server/database models, and headset and shop projects show generic blocks. |
| Portrait dial | Nothing | Decorative. |
| Envelope (contact) | Send a message | Yes. |

Style is inconsistent: brushed-metal WebGL, flat 2D-canvas isometric and CSS 3D all on one site, with
different light directions. The "3D" walkthroughs are painted on a 2D canvas, so there are no real shadows.

### Design, clarity, interaction
- Homepage is a standard template order. Best numbers are buried in a paragraph; employers are missing from the homepage timeline.
- Two different oranges (#ff914e and #fa5b0f); About uses an older style with uppercase tags.
- Skills are 31 equal tags, so nothing says what DK is strongest at.
- 404 page has overlapping digits and no useful links.
- Motion is a 14 px fade on everything; no link between sections.

### Performance
- Already strong, so the budget is: keep Lighthouse 90+ and load any 3D engine lazily.
- /portfolio mobile blocks for 400 ms drawing every cover on the main thread.

### Security
- Good already: server-side `requireAdmin` on every admin route, same-origin write check, image re-encoding, contact validation and rate limit. No secrets found in git history.
- [ ] No Content-Security-Policy, nosniff, frame, referrer or permissions headers on public pages.
- [ ] npm audit (production): 8 critical, 18 high, 15 moderate, 2 low. Includes nuxt, vue, devalue, seroval, sharp.
- [ ] `/api/track`: no rate limit or body limit, and it writes to the database. Salt has a hardcoded fallback.
- [ ] `/auth/github`: no rate limit. Logout is a GET, so another site can sign the owner out.
- [ ] Upload limit trusts the Content-Length header only.
- [ ] Several dependencies are set to "latest", so builds are only stable because of the lockfile.

### Accessibility, SEO, mobile
- Lighthouse 100 for both. Page titles and descriptions for About, Work and Contact are hardcoded.

### Still needs a code change today
- [ ] Uploading a resume PDF (only a link can be changed)
- [ ] Theme colours
- [ ] SEO for About, Work, Contact
- [ ] Project category, context label, 3D model
- [ ] 3D settings (on/off, numbers used in demos)
- [ ] Hiding a single skill, experience entry or highlight without deleting it
- [ ] Deleting or renaming images; choosing an image from the library in a form
- [ ] Reordering without typing sort numbers
- [ ] Deleting messages

---

## Plan
1. v1: fix what is broken, close the security findings
2. v2: homepage as the request's journey, with a real 3D world
3. v3: projects and case studies, one distinct model per project
4. v4: no-code admin for everything listed above
5. v5: About, Contact, 404 in the same concept
6. Then critique and continue while it is a real improvement

---

## Versions

### overnight-v1: repairs and security
**Changed**
- Admin > Resume saves again (was always rejected) and shows errors. Focus text limit raised from 180 to 280 characters, since the live text is 196.
- Content-Security-Policy using hashes of the real inline scripts (works with cached pages), plus nosniff, frame, referrer, opener and permissions headers.
- Rate limits: sign-in 20 requests per 10 minutes, analytics 120 per minute with an 8 KB cap. Uploads are measured as they arrive.
- Sign-out is now a same-origin POST. Removed the hardcoded analytics salt.
- Dependencies: critical 8 to 0, high 18 to 0 or 1 (build tools). Nuxt 4.7, sharp 0.35. "latest" ranges replaced with real versions.
- `migrations/content-fixes.sql` corrects swapped project screenshots. **Not run. Review it first.**

**Verified** Unit 31/31, browser 18/18, build passes, no console errors with the policy on, resume and focus saved through the real admin page.

**Not covered** The repo has no lint script, so there was none to run. GitHub sign-in itself needs your OAuth keys and was not tested.
