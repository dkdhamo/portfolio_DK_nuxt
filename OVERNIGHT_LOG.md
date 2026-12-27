# Overnight log

<!-- MORNING REPORT: kept current after every version -->
## Morning report

**Status, 27 December 2026:** versions 1 to 19 are live. I checked the live site after your push: it is exactly version 19. Version 20 is finished on the branch `portfolio-overnight` and waits for you to deploy it. I pushed and deployed nothing.

### See it
1. `npm install`, then `npm run dev:local` and open http://localhost:3000. It uses `.env.local` and a local copy of your public content.
2. Admin: open http://localhost:3000/admin on the same computer. Local sign-in is automatic in development. The live site still uses GitHub sign-in.
3. Move the mouse or scroll on the homepage to start the 3D. The "3D on/off" switch is in the bottom bar (top right on phones).

### What changed
| Tag | Change |
|---|---|
| `overnight-v1` | Broken admin saves repaired, security audit findings closed, dependencies updated |
| `overnight-v2` | New homepage: the visitor sends a request through eight 3D stops built from your real results |
| `overnight-v3` | Projects page and case studies: each project has its own 3D model and a 3D walkthrough you can click through |
| `overnight-v4` | No-code admin: resume upload, colours, page SEO, links, hide, reorder, image library, live previews, clear errors |
| `overnight-v5` | About, Contact and the 404 page rebuilt in the same concept: skills as 3D layers, a letter that fills in as you type and seals when sent |
| `overnight-v6` | The first screen fits small laptops and says where you work now |
| `overnight-v7` | Homepage stops rebuilt around your strongest work, text corrected across the site, and on phones the 3D stays in view above the controls |
| `overnight-v8` | Four new case studies, each with its own 3D model, colour and walkthrough, linked from the homepage stop that demonstrates it |
| `overnight-v9` | The visitor's own words travel through every stop, and the page ends with a receipt of what they did |
| `overnight-v10` | Projects page easy to scan, 3D pictures for shared links, first tests in Firefox and the Safari engine |
| `overnight-v11` | Final regression check, and the back-to-top button no longer covers text on laptops |
| `overnight-v12` | The theme reaches everything: page colours, still pictures, 3D, hover colours and the browser tab icon |
| `overnight-v13` | Phones and tablets: fixed top bar that the logo never crosses, a list of stops, swiping, a sideways layout and a tablet layout |
| `overnight-v14` | Contact is a working scene: a pencil writes along with the form, wrong fields turn pink, sending seals the letter and drops it into the inbox |
| `overnight-v15` | A homepage scene for every project, which you show, hide and order in Admin > Site editor > Project scenes on the homepage |
| `overnight-v16` | The homepage Contact stop plays its own story, Send never loses a tap on phones, and the final regression check passed |
| `overnight-v17` | Shared links with tracking tags open from the cache, project filters answer at once, old resume links lead to the current one, pages print cleanly |
| `overnight-v18` | One logo and one job title everywhere, work history that reads in seconds, and a first screen that fits real phones |
| `overnight-v19` | The request box also fits the shortest phones, a resume link cannot lead in a circle, and in the admin every answer stays in view |
| `overnight-v20` | The open technical issues: a development server that no longer crashes, no package warnings, a quiet console when a visitor leaves, and pages that recover when a browser fails at 3D |

### Performance, before and now (local production build)
| Lighthouse performance | Before, phone / desktop | Now, phone / desktop |
|---|---|---|
| Home | 99 / 100 | 97 / 100 |
| Projects | 89 / not measured | 98 / 100 |
| Case study | not measured | 99 / 100 |
| About | 98 / not measured | 100 / 100 |
| Contact | 100 / not measured | 100 / 100 |

Accessibility, best practices and SEO are 100 on every page. 3D runs at 57 to 61 fps on the homepage stops and 60 while scrolling (Intel Iris Xe graphics).

The "now" column was measured with version 16 on a quiet laptop. During version 18 the laptop was busy, and the same page scored between 82 and 94. So I measured versions 17 and 18 in turns under the same load. The main content appears after 2.6 s on the homepage and 2.2 s on the projects page in both (phone profile). Version 18 loads 2 KB more. The first visit takes about 433 KB in 31 files, and it was 476 KB in 37 before version 17.

### I need your decision
1. **Deploy** version 20. See "Merge or go back" below. It needs no database change.
2. **Resume PDF.** A new one-page draft is in `.data/resume-draft/` on your computer (Git ignores it). Check it, then upload it in Admin > Resume. `/resume` and every older link then open it.
3. **Shop link.** The online shop of the e-commerce project no longer exists, so its button leads to an error. Review and run `migrations/content-shop-link.sql`, or clear "Live URL" in Admin > Projects.
4. **Missing facts.** Add the technologies and the year of the exam platform, and the years of the load test agent, document search and component library. They stay hidden until you fill them in at Admin > Projects.
5. **Private points** are in `NOTES.local.md` on your computer. Git ignores that file.

### Known issues and unverified
- GitHub sign-in could not be tested without your keys. Email delivery from the contact form was not tested either.
- Not tested on a real phone, only in phone-sized browsers. Please open the site once on an iPhone.
- Firefox 142 and WebKit 26 (the engine of Safari, as a Windows test build) pass their tests with 3D on. The newest test builds, Firefox 162 and WebKit 27.2, cannot be used for 3D on this laptop: they hang on a single triangle on an empty page. With 3D off the site passes in both. I could not try a normal Firefox window, because Firefox is not installed here.
- The console can still show `NUXT_E7002` when someone presses the browser's Stop button while the next page is being fetched. Browsers do not report that button. Nothing visible happens.
- A tab crashed twice while several test browsers ran at once and the laptop had almost no free memory. It did not happen in 57 rounds with one browser. If it happens in the first seconds of a scene, version 20 opens the page without 3D after a reload.
- Nuxt prints that Node 22.16 is unsupported and that it wants 22.21 or newer. Everything works with 22.16. The README asks for Node 24.
- In the local preview the older file `DK_resume.pdf` still opens itself, and Nuxt prints a warning about it. On the live site its address leads to the current resume.
- The repository has no lint script. I ran a type check instead.

### Merge or go back
- Merge: `git checkout master && git pull && git merge portfolio-overnight`, then push. Vercel deploys it.
- Look at one version: `git checkout overnight-v20`
- Go back to a version on the branch: `git checkout -b my-choice overnight-v16`
- No new migration is needed for the site to work. `migrations/content-shop-link.sql` only corrects one project.
- After changing colours in the admin, run `node scripts/share.mjs http://localhost:3000` to draw the pictures for shared links again. The icons follow by themselves.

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
- [x] **Admin > Resume cannot save.** The page sends the record's `id`; the server rejects unknown fields (400) and the page shows nothing.
- [x] **Focus text cannot be edited unless shortened.** Live text is over the 180-character limit.
- [x] Skills, experience, highlight and delete actions fail silently in the admin.
- [x] Two project screenshots are swapped. `migrations/content-fixes.sql` corrects them.
- [x] Case study context labels ("Professional work", "Learning exercise") and categories are hardcoded per slug.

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
- [x] Two different oranges (#ff914e and #fa5b0f); About uses an older style with uppercase tags.
- [x] Skills are 31 equal tags, so nothing says what DK is strongest at.
- [x] 404 page has overlapping digits and no useful links.
- Motion is a 14 px fade on everything; no link between sections.

### Performance
- Already strong, so the budget is: keep Lighthouse 90+ and load any 3D engine lazily.
- /portfolio mobile blocks for 400 ms drawing every cover on the main thread.

### Security
- Good already: server-side `requireAdmin` on every admin route, same-origin write check, image re-encoding, contact validation and rate limit. No secrets found in git history.
- [x] No Content-Security-Policy, nosniff, frame, referrer or permissions headers on public pages.
- [x] npm audit (production): 8 critical, 18 high, 15 moderate, 2 low. Includes nuxt, vue, devalue, seroval, sharp.
- [x] `/api/track`: no rate limit or body limit, and it writes to the database. Salt has a hardcoded fallback.
- [x] `/auth/github`: no rate limit. Logout is a GET, so another site can sign the owner out.
- [x] Upload limit trusts the Content-Length header only.
- [x] Several dependencies are set to "latest", so builds are only stable because of the lockfile.

### Accessibility, SEO, mobile
- Lighthouse 100 for both. Page titles and descriptions for About, Work and Contact are hardcoded.

### Still needs a code change today
- [x] Uploading a resume PDF (only a link can be changed)
- [x] Theme colours
- [x] SEO for About, Work, Contact
- [x] Project category, context label, 3D model
- [x] 3D settings (on/off, numbers used in demos)
- [x] Hiding a single skill, experience entry or highlight without deleting it
- [x] Deleting or renaming images; choosing an image from the library in a form
- [x] Reordering without typing sort numbers
- [x] Deleting messages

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
- `migrations/content-fixes.sql` corrects swapped project screenshots.

**Verified** Unit 31/31, browser 18/18, build passes, no console errors with the policy on, resume and focus saved through the real admin page.

**Not covered** The repo has no lint script, so there was none to run. GitHub sign-in itself needs your OAuth keys and was not tested.

### overnight-v2: the homepage is a request's journey
**Why** The old homepage followed the usual template order, hid its best numbers in a paragraph, and had 3D that looked good but did not explain anything.

**Changed**
- Eight stops in one 3D world, joined by a line that the visitor's orange request travels along. Type a question at the start and the assistant answers it when you arrive at the AI stop.

| Stop | What the 3D shows | What the visitor can do |
|---|---|---|
| Start | Your DK mark | Turn it, send a request |
| Search | A lane that reads everything next to one with an index and a cache | Race 850 ms against 200 ms at real speed or 5 times slower |
| Workers | Three workers and a queue | Stop and resume each one, watch the queue grow and recover |
| Tests | A wall with 40% or 85% of its squares filled | Send the same 20 bugs at both levels |
| AI tools | Assistant, MCP server, Azure DevOps, documents | Ask a question and see which tool it uses |
| Projects | One distinct model per project | Choose and open a case study |
| Background | Steps for degree, Codingmart, TransPerfect | Read, open the resume |
| Contact | An open envelope and a receipt of the visit | Write to you |

- Every 3D action also has a normal button. Without 3D the page shows still pictures of the same scenes (`scripts/posters.mjs` makes them again after a scene changes).
- Lighter paths: still pictures for data saver, very weak computers and computers without a graphics card. Instant results for reduced motion. Resolution drops automatically if frames are slow. Motion starts with the first input and rests after 20 seconds.
- One typeface (Archivo, 52 KB, on this site's own server) replaces Poppins and Open Sans.
- Site editor: text and numbers of every stop, 3D on/off, idle motion. Fields that no longer had an effect were removed.
- Removed the retrieval instrument, impact icons, portrait dial and tour dialog.

**Verified** Unit 39/39. Browser 16/16, including no scripts, no WebGL, keyboard, touch and a real click on a 3D worker. Type check clean. No console errors, no sideways scrolling from 320 to 1440 px. Edited, rejected and published through the real editor on local data.

**Decisions** The simulations use your published figures, and the page says they are simulations. "Under 200 ms" is shown as 200 ms. Jobs now come before skills in Background, unless you had arranged that section yourself.

### overnight-v3: one model and one walkthrough per project
**Why** Every project cover used the same few blocks, painted on a 2D canvas, so nobody could tell the projects apart. Drawing them also blocked phones for 400 ms.

**Changed**
- Each project has its own 3D model: a tool hub (MCP server), a bookshelf with one glowing book (knowledge assistant), blocks moving out of a monolith (Java migration), a headset (AR-VR) and two stalls with one basket (shop). Hover plays its idea, dragging turns it.
- The case study walkthrough is real 3D. The orange request rolls between three parts. Click a part or use the buttons.
- The knowledge assistant case study has a small working search over sample passages. It shows which words matched and declines unrelated questions.
- Category, type of work and 3D model can be chosen in the project editor, with a picture preview. No migration is needed because they live in an existing field.
- All models on a page share one graphics context. They are built only when near the screen, one at a time. Still pictures show before that and whenever 3D is off.

**Verified** Unit 39/39, browser 19/19, type check clean, no sideways scrolling at 320, 390 and 1366 px. Saved a model and category through the real editor on local data, then restored them.

**Failed first** A case study scored 89 on phones because the walkthrough was built while still off screen. It now waits, and scores 99.

### overnight-v4: change everything without code
**Why** Eight kinds of content still needed a code change, and most saves failed without telling you.

**Changed**
- **Resume:** upload a PDF, switch between uploads, go back to the included one. Files with scripts or attachments are refused.
- **Skills, experience, selected impact:** one shared list with drag or arrows to reorder, Hide, Edit and Delete.
- **Projects:** reorder, hide and delete from the list. The cover and gallery use an image picker instead of pasted addresses.
- **Media:** describe, delete, and see where each image is used. An image in use cannot be deleted.
- **Site editor:** colours (four presets or your own, unreadable ones are refused), title and description for About, Projects and Contact, and up to six extra links.
- **Preview** shows unsaved edits on the real page, at desktop or phone width, for the site editor, profile and projects.
- **Messages:** reply, mark as new or read, delete.
- Every save reports success or names the field to fix. Every delete asks first and suggests Hide.
- The README was rewritten where it described the old site.

**Bugs found on the way** "Mark read" on messages never worked: the server refused the request and the page said nothing. Fixed.

**Security** Hidden entries are removed on the server, so they never reach visitors. The nine separate write endpoints became one checked set. A test calls 21 admin routes signed out and expects 401 from all of them.

**Verified** Unit 45/45, browser 19/19, type check clean. Every screen was used in a real browser on local data, then the data was restored. No sideways scrolling at 390 and 768 px. The site was also run without the new migration to confirm that it still works.

**Decisions**
- Hiding uses a new small table instead of a new column, so the live site cannot break if the code goes out before the migration.
- The still pictures shown before 3D loads keep the original orange when you pick another accent. `scripts/posters.mjs` makes them again.
- Node: the installed 22.16 works but Nuxt 4.7 recommends 22.21 or newer.

### overnight-v5: About, Contact and the 404 page
**Why** These pages still used the old template: 31 equal skill tags, a second orange, a 160 KB stylesheet, and a 404 page with overlapping digits.

**Changed**
- **About:** name, role, resume and contact links first, then the four impact numbers. Skills are a 3D stack, one layer per group and one tile per skill. Pick a layer on the model or in the list and both respond. Every skill is also plain text.
- **Contact:** a 3D envelope next to the form. The letter gains a line for each finished field, then the envelope closes and is sealed after sending. Email, phone and links are readable text.
- **404:** shows the address that failed and links to every page. The picture is a request whose track ends before the server.
- **Phones:** the request box on the homepage is now visible above the bottom navigation at 390x844 and 360x740. On a short 390x664 screen the navigation still touches its lower edge.
- **3D switch:** visitors who turned 3D on earlier get it at once, without having to move the mouse.
- **Clean-up:** the shared stylesheet went from 25.7 KB to 1 KB. Bootstrap and the icon font (190 KB unpacked) load only in the admin. Unused components are gone.

**Bugs found on the way** Without JavaScript the 404 page showed the internal address `/__nuxt_error`. Fixed, with a test.

**Verified** Production build, type check clean, unit 45/45, browser 21/21 (two new tests). Every layer was picked on the model and the form was sent with a simulated reply. Checked at 360, 390, 820, 1366 and 1920 px: no sideways scrolling and no console errors, apart from the 404 status itself.

**Not verified** The admin screens were not all opened again after the shared stylesheet shrank. Only the sign-in page was. This is the first item for the next version.

### overnight-v6: the first screen on small laptops
**Why** A 1366x768 laptop leaves about 625 px of height inside Chrome. There the request box and all three buttons on the homepage were hidden behind the bottom bar. The first screen also did not say where you work.

**Changed**
- Short windows get a compact layout. All eight stops now fit 1366x625 with their controls visible.
- The portrait sits beside your role, followed by "Now at TransPerfect, Chennai". This comes from Current role in Admin > Profile.
- The back-to-top button no longer covers the copyright line, and the arrow on "Next project" stays on its line.

**Verified** Type check clean, unit 45/45, browser 22/22 (one new test for the 625 px window). Checked at 1280x580, 1366x625, 1366x768, 1536x864 and 390x844. All 11 admin screens opened at desktop and phone width, and the edit, upload, hide, reorder and delete flows ran on local data, which was then restored. This closes the open point from v5. `npm run dev:local` starts the site and the admin.

### overnight-v7: your strongest work, and phones that show it
**Why** The homepage demonstrated general results. The stops now show more specific work, which is easier to remember. On phones, the controls also scrolled away from the model they change.

| Stop | What the 3D shows | What the visitor can do |
|---|---|---|
| Search | A block of up to 2 million values meets a gate that accepts 4,096. The new path cuts it into chunks that fit | Choose the number of values, send the search and see which path answers |
| Workers | Three workers, a queue and a tray for failed events | Stop a worker, or send a bad event and watch it fail three times and be set aside |
| Exam | One figure for each person: 2,000 real and 4,000 in the load test | Drag from an empty hall to the full load test |
| AI tools | A third source, load test data | Ask why a load test failed and read the evidence for the likely cause |

- **Phones:** the scene is now a band at the top of the screen and the text scrolls below it, so every tap shows its effect. The empty space between stops is gone, labels stay inside the screen, and the canvas draws about a third of the pixels.
- **Text:** introduction, highlights, jobs, skills and three case studies were rewritten. The Azure DevOps page now says which part was yours.
- **Admin:** all new numbers, texts and sample findings can be edited. Saved homepages from before this version take the new stops, and keep any other text you edited.

**Verified** Unit 47/47, browser 23/23, type check clean, no console errors. Lighthouse: home 98 / 100, About 100 on phone. 60 to 61 fps at the changed stops, also with 4,000 figures. Checked at 1366 x 625, 390 x 844 and 360 x 640, with 3D on and off.

**Critique** A recruiter now meets four concrete stories, but three of them (the load test agent, the exam platform and the component library) have no case study to open. That is version 8.

### overnight-v8: a case study behind every claim
**Why** The homepage told four strong stories, but none of them had a page with details.

| Case study | 3D model | Walkthrough question |
|---|---|---|
| Load Test Analysis Agent | A lens finds the failed bar in a row of results | How does a failed test become a likely cause? |
| Document Search and Event Workers | A large block is cut into chunks that fit the database | What happens when one event keeps failing? |
| Online Exam Platform | An answer sheet in front of rows of candidates | What happens when 2,000 people start together? |
| Material UI Component Library | A board with a button, a switch and a slider that move | How does one fix reach three applications? |

- Every homepage stop has a "Read the case study" button. You choose the project in Admin > Site editor. If a project is hidden or deleted, its links disappear by themselves.
- The homepage shows the first six projects and links to all nine.
- Four new walkthrough parts (test results, people, event queue, interface parts) and four new models can be used for any project in the admin.
- System fonts are now scaled to the site font. Before, a title could wrap differently when the font arrived and push the page down (layout shift 0.134 on one page, now 0).

**Verified** Unit 48/48, browser 24/24, type check clean, no console errors. Lighthouse on phone: home 99, projects 100, case studies 99 to 100. 61 fps at the projects stop with six models. The SQL file was run twice on the local copy and added the projects once.

**Critique** The site says "you are the request", but the visitor's words disappeared after the first screen, and the receipt only counted seconds. That is version 9.

### overnight-v9: the request arrives
**Why** The concept had a beginning and no end.

- The orange capsule carries the words the visitor typed, from stop to stop. On phones they show while travelling, because space is short.
- The last stop prints "What your request did": the question asked, values searched, workers stopped, bad events sent and people seated. It lists only what really happened, and says so when nothing did.
- If the assistant has no document for a question, it offers "Send this question to me instead". The words are then waiting in the contact form.
- The words stay in the browser until the visitor sends the form. They are not in the address or the statistics, and a test checks this.

**Verified** Unit 49/49, browser 25/25, type check clean. Lighthouse: home 98 / 100, contact 100 on phone. 60 to 61 fps. One older test tapped a button before the page was ready when the computer was busy. It now waits, and passed six times under load.

### overnight-v10: easy to scan, easy to share
**Why** With nine projects, the projects page showed one per screen. Shared links still showed the old design, and three projects used an SVG, which LinkedIn and WhatsApp do not display.

- The projects page has three columns. Three projects fit the first screen, and the page is 2,400 px long instead of 3,850.
- The site and each project have a share picture made from the 3D model. `scripts/share.mjs` makes them again after a change. `migrations/content-projects.sql` sets them on the live site.
- The homepage introduction is now a full sentence.
- The selected filter stays readable while the mouse is over it.

**Verified** Unit 49/49, browser 26/26, Firefox 1/1, Safari engine 1/1, type check clean. A new test checks that every public page has a share picture in PNG or JPEG. Lighthouse for the projects page: 98 on phone, 100 on desktop.

### overnight-v11: final check
**Why** The last review found one visible fault and no missing feature.

- The back-to-top button sits in the page margin. On laptops it covered the end of some lines. Below 1,200 px there is no room for it, so it is hidden.
- The README explains how to refresh the share pictures.
- I looked at repeating the homepage simulations inside the case studies and decided against it. Each case study already has its own 3D walkthrough.

**Verified on this version**

| Check | Result |
|---|---|
| Unit tests | 49 of 49 |
| Chrome browser tests | 26 of 26 |
| Firefox and Safari engine | 2 of 2 |
| Type check | clean |
| 13 pages at 4 screen sizes | no overflow, no broken images. Only the prefetch message described under known issues |
| Lighthouse, phone | home 99, projects 100, case study 99, about 100, contact 100 |
| Frame rate with 3D, 1366 x 768 | 60 to 61 at five homepage stops and while scrolling |
| Admin routes without a session, production build | all 9 tested answer 401 |
| Admin in the browser (skills, jobs, images, projects, resume, messages, profile) | all pass on the development server, local data restored |
| Secrets in the branch | none found |

### overnight-v12: one theme everywhere
**Why** You chose Mint on charcoal and still saw orange. The still pictures had orange baked in, so a scene turned mint when 3D started and orange again when it stopped. The homepage also ignored the page colour.

- `app/utils/skies.ts` works out every colour from your accent and page colour. The pages and the 3D read the same values.
- Still pictures are neutral, and the browser tints them. The accent can be any colour without making new pictures.
- With a page colour other than the original, each section keeps a hint of its own colour and takes the rest from the page.
- With a pink accent, failures are red instead of pink, so they stay different from normal requests.
- The original orange theme looks the same as before.

**Not included** The pictures shown when someone shares a link keep their colours until you run `node scripts/share.mjs http://localhost:3000`. They should match the theme of the live site, so run it after you choose one.

**Verified** Unit 53/53 (4 new), Chrome 26/26, type check clean. Lighthouse on phone: home 97, projects 98, about 100, contact 100. Photographed in orange, mint and pink.

### overnight-v13: made for touch
**Why** On phones the top bar scrolled away while the 3D stayed, so on the way back the large 3D logo cut through the bar. Held sideways, the phone page was broken: the bar cut the scene and the menu covered the text. Tablets left a third of the screen empty.

- **Top bar** on phones and tablets stays in place, and the scene starts below it.
- **List of stops** behind the button in the middle of the bar, for example "3/8 Workers". Every stop ends with a link to the next one.
- **Swipe** the projects to bring the next one to the front. This works with the mouse too.
- **Sideways phones** show text on the left and the scene on the right, with the menu at the top.
- **Tablets held upright** get a larger scene and larger text. About and the case studies use two columns.
- **Projects on phones** have shorter cards.
- Hints say "tap" and "swipe" on touch screens, and buttons react when pressed.

**Verified** Unit 53/53, Chrome 31/31 (5 new touch tests, one of them checks that the scene never crosses the bar), type check clean. 13 pages at 4 sizes without overflow, plus photographs at 320, 375, 390, 820, 844 and 1024 wide. Lighthouse for home: 97 on phone, 100 on desktop, accessibility 100.

### overnight-v14: a Contact page that answers

You said the Contact page looked very simple. The scene is now the form's mirror, so every movement means something:

- **Writing:** a pencil writes each line of the letter while you type, moves to the field you are in, and a stamp appears for the subject. Ticks and a line along the top of the form show what is finished.
- **Mistakes:** wrong fields become pink lines and the envelope shakes.
- **Sending:** the flap closes, the letter is sealed, waits while the message is really being sent, then flies into the inbox and the flag goes up. If sending fails, the letter opens again and nothing typed is lost.
- **Afterwards:** a line under the button repeats the address the reply goes to, so a typing mistake is noticed.
- **Clicking the letter or the inbox** leads to the next empty field.
- **Phones and tablets:** the scene was a 128 px picture beside the title. Now it stays in view above the form while you write. On a sideways phone it stands beside the form.

Two older faults found on the way: tapping Send while a wrong field was active showed its error, which pushed the button away and lost the tap; and a scene stopped moving after 20 seconds without the mouse, even while someone was typing. Both are fixed.

Checks: unit 53/53, Chrome 35/35 (4 new for Contact), types clean, Lighthouse 100 on phone and desktop. An email is not sent during tests; the server's answer is simulated.

### overnight-v15: a homepage scene for every project

All nine projects now have their own homepage scene. The project's 3D model stands behind the three real parts of its system, taken from its case study. The visitor's capsule, with the question they typed, travels from part to part with "Next step" or by clicking a part, and the model starts moving when the result arrives.

**Your controls:** Admin > Site editor > "Project scenes on the homepage". Check a project to show it, use the arrows for the order, then Preview and Publish. "Project scenes" in Page layout moves or hides the whole group. A project you add later gets a scene automatically.

**What shows at first:** six projects. The other three (load test agent, document search, exam platform) start unchecked because the stops AI tools, Search, Workers and Exam already show them. If you hide such a stop, the scene of its project appears instead, unless you chose otherwise.

**Length:** the homepage now has 14 stops. Every project scene has a "Skip the projects" link, the bar shows projects as small ticks, and the stop list on phones scrolls if needed.

Also fixed: on phones the "Tap ..." hints of every stop after the first were hidden behind the text; and only the next three stops are built in advance, so a longer homepage does not start slower.

Checks: unit 58/58, Chrome 36/36, types clean, admin flow tried from checkbox to public page (local data restored), invalid data refused with 400. Lighthouse 96 phone, 100 desktop. 61 fps on the new stops, 57 while scrolling.

### overnight-v16: the request arrives, and so does the tap

- **Homepage Contact stop:** it was one envelope on a big empty plate. Now the visitor's capsule hops into the inbox, the flag goes up, and the pencil starts a letter back. That is what the heading says: "Your request made it. Now send one to me."
- **Lost taps on Send, phones only:** when the finger touched Send, the bottom bar came back exactly under it and took the tap, about every second time. A new test caught it. The bar now stays away while someone uses the form. 12 of 12 taps arrived afterwards.

**Final check:** unit 58/58, Chrome 36/36, Firefox and Safari engine 2/2, types clean, 52 page and size combinations without a problem, 7 admin routes refuse strangers (401), all admin flows pass, no secrets in the branch. The Firefox and Safari run, the page sweep and the admin flows ran just before the last small change to the bottom bar; everything in Chrome ran after it.

### overnight-v17: speed and repairs after the launch

**Why** The site is live, so this audit used the real address, a real phone profile and the links people share.

**Speed**
- A link with a tag (`utm_source`, `ref`, `fbclid`) used to skip the page cache and took about 2.1 s. The cache now ignores every parameter except the project filter. A plain link takes 0.15 to 0.4 s.
- Project filters waited for a data file, about 1 s the first time. The list now changes at once and the address follows. Pressing a filter right after arriving from the homepage used to do nothing. That works too.
- The first visit loads 431 KB in 31 files instead of 476 KB in 37. The page data came twice, and parts of the admin were fetched ahead of time.
- Portraits match their place: 240 pixels wide instead of 640 on the homepage, and 440 instead of 1,024 on a phone's About page.

**Repairs**
- `/resume` always opens the current resume. `/cv` and the three earlier file names lead there too. `/projects` and `/work` lead to the projects page.
- Case study addresses stay clean. The way back still remembers the filter.
- Printing, or saving as a PDF, gives dark text on white without menus and 3D. About went from 4 pages to 2.
- The "Back" button of the walkthrough has the same name for screen readers as on the screen. It was the only accessibility failure left.
- The contact form has a hidden field that only robots fill in. Such messages are kept in the admin, marked "[Possible spam]", and send no email.
- Four packages that run on the live server are up to date: the database client, drizzle, sign-in and email.

**Checked** 59 unit tests, 42 browser tests in Chrome, Firefox and the Safari engine, no type errors, no accessibility failures on 6 pages in 2 sizes, and the cache settings in a Vercel build. The faster shared links can only be measured after the next deployment.

### overnight-v18: one brand, and a first screen that fits real phones

**Why** A full audit of the live site from three sides: a recruiter with 30 seconds, a search engine, and a visitor on a real phone.

**One brand**
- The browser tab, the home screen icon, the install file and the header use the same DK logo in your published colours. Before, the icons still showed an older orange logo. Change the colours in the admin and the icons follow.
- Pictures for shared links are mint now, and About and Contact have their own.
- One name and one job title in every page title, in the search data and in the shared pictures. Descriptions end at a whole sentence.

**For recruiters**
- The first screen says "3+ years of experience, now at TransPerfect, Chennai". The years are counted from your first job, so they stay correct.
- Project cards, scenes and case studies say where the work was done, for example "Professional work at Codingmart Technologies". The server no longer sends the other names in the client field to visitors.
- About shows each job as one sentence and a short list instead of a paragraph. Education has its own heading on the homepage.
- Contact shows your city, and the form says "Your name", "Your email" and "Your message".

**Phones**
- Browser bars leave most phones only 640 to 740 px of height. There, the request box on the first screen was hidden behind the bottom bar: by 46 px on an iPhone in Safari, and by 82 px on a small Android phone. It is in view now.
- Name tags in the scenes no longer cover each other. On small phones 5 pairs did, now none.
- A link to a stop, the list of stops and "Send it" could end up to 950 px too far when the 3D started on the way. They now arrive at the stop.
- Back and Forward show a page at its old place at once. Before, it glided down from the top.

**Also repaired**
- `/resume`, uploaded files and the icons answer link checkers that only ask for the headers. They got "not found" before.
- The dead shop link and its text have a migration for you to review: `migrations/content-shop-link.sql`.
- The README starts with what the project is, and this log is shorter where it repeated settled questions.

**Checked** 65 unit tests and 50 browser tests (48 in Chrome, 2 in Firefox and the Safari engine), no type errors, no accessibility failures on 6 pages in 2 sizes, name tags at 8 screen sizes, and 17 combinations of processor speed and timing for links that arrive while the 3D starts. The migration ran twice on a copy of the live content. I inspected a Vercel build but did not deploy it, so the new icon addresses are unproven on Vercel itself. If the server cannot draw an icon there, it leads to the vector logo.

### overnight-v19: the shortest phones, and answers you can see

**Why** A last review of the code since version 16, the one layout fault that was still on the list, and a look at every admin page.

**For visitors**
- On the shortest phones, such as an iPhone SE in Safari (553 px high), the bottom bar covered 37 px of the request box on the first screen. It is in view now, 20 px above the bar.
- `/resume` opens the address saved in Admin > Resume. Saving `/resume`, `/cv` or the full address of an earlier resume there would have sent every Resume button round in a circle. The admin refuses these now and says why. If one arrives anyway, the server keeps the resume that comes with the site.

**In the admin**
- The answer to a button is on the screen now. Before, it could appear at the top of the page or below a long form, so a refused save looked like a button that does nothing. In forms it stands right above Save. On lists it follows the screen for eight seconds, and a problem stays until the next action.
- The admin and the sign-in page use the accent colour you published, and change with it. They still had the old orange.
- An accessibility check of 12 admin pages in 2 sizes had 17 findings. Now it has none.

**Checked** 65 unit tests and 51 browser tests (49 in Chrome, 2 in Firefox and the Safari engine) on the final build, and no type errors. The first screen fits 9 phone sizes from 320 x 568 to 390 x 844. No name tag covered another in five seconds of motion at 4 stops, at about 60 frames per second. In the admin I pressed the buttons on 5 pages at laptop and phone size, and each answer was on the screen. The admin checks used a local sign-in and a copy of the test database, so the real GitHub sign-in is still untested.

### overnight-v20: the open technical issues

**Why** Four technical issues were still open in this log. The cause of three is proven. The fourth, the blank tab, no longer happens, and everything points to Chrome itself.

**The four issues**
- **Blank tab in Chrome after closing the 3D homepage.** Most likely Chrome itself, not the site. In the night to 24 December Chrome 158 was running with an unfinished update to 159. The jam was last seen at 03:32 and the update finished at 04:10. It has not come back since: not with the current site, and not in 27 rounds with the old version 4 that showed it before.
- **Security warnings in the build tools.** `npm audit` now reports 0. Before it was 10, or 14 with the test and database tools. `overrides` in `package.json` raises `tar`, `minimatch` and `esbuild` inside those tools.
- **Crashes of the development server.** After every change the server stops its worker. The database module was unloaded with it while its own threads were still running. Now the module stays loaded, and the database is closed first. Before, the server crashed after 3 reloads, and at the first change of a setting. Now it passed 60 reloads and 6 changes of a setting. My earlier advice was wrong: Node 24 crashes in the same way.
- **`NUXT_E7002` in the console.** Leaving the site or reloading now ends the fetching of next pages first. The message is gone in Chrome, Firefox and the Safari engine.

**Found on the way: a browser that fails at 3D**
- On Contact and the case studies the scene vanished when the browser took 3D away. Phones can do that while another app is open. The last picture now stays, and the scene moves again when 3D returns. The homepage starts its 3D again by itself.
- If a browser hangs or crashes on 3D, every new page used to try again and hang again. Now the next pages open without 3D for a day, with all their still pictures. The 3D switch still starts it. This covers the start and every stop on the homepage. Tested with a browser that really hangs (18 seconds on the first page, 0.1 on the next) and with tabs that really crashed and were loaded again at once.
- 3D no longer starts in a tab that the visitor has not looked at yet.

**Your push** The live site is version 19. The new addresses, icons, share pictures and the sign-in lock of the admin work. Links with a tracking tag now open in 0.12 to 0.47 s in most cases (once 0.96 s), before in 2.1 s. In Chrome, 8 pages in 2 sizes show no error, no broken picture and no sideways scrolling.

**Checked** 66 unit tests and 58 browser tests (54 in Chrome, 2 in Firefox 142 and WebKit 26 with 3D, 2 in Firefox 162 and WebKit 27.2 without 3D), no type errors, and a clean install from the lock file. I started the function that Vercel would run on this computer: 11 addresses answered as they should. I also ran the crash and the console message without the fix, and both came back. Scrolling through the homepage is as smooth as in version 19, measured on the same computer with the same content.
