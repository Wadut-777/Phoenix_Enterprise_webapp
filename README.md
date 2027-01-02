# Phoenix Enterprise: website and CMS

MERN stack: React + Vite + TypeScript + Tailwind, Express, MongoDB (Mongoose).

## What is in this repo

**Phase 1: public website.** Home, about, services, projects (grid/masonry, filters, search, detail with gallery and
before/after), industries, careers with resume upload, contact, news, insights, FAQs, legal pages, 404, sitemap.xml,
robots.txt, per-page SEO and JSON-LD. All content comes from MongoDB.

**Phase 2: CMS.**
- **Admin area at `/admin`:** overview dashboard, pages, navigation menus, header/footer/contact settings, SEO overview,
  services, projects and categories, industries, news and insights, testimonials, client logos, FAQs, media library,
  enquiries (with CSV export), job openings, career applications (resume download), users and roles, activity log.
- **Visual editor ("Edit Website"):** sign in, open any CMS page and press the orange *Edit Website* button (bottom left).
  Click text to edit it in place; use the block toolbar (drag handle, up/down, duplicate, delete); *Add block* bars appear
  between blocks; the side panel edits images, videos, links, lists, colours, spacing and alignment. Undo/redo, autosaved
  drafts, Preview mode with desktop/tablet/mobile widths, Publish (or schedule) and Normal view.
- **Blocks:** hero, company intro, text, text + image, two columns, full-width image, service grid, project gallery, feature
  list, industries, process, statistics, client logos, testimonials, leadership, FAQ, video, CTA banner, contact form,
  custom HTML (administrators only).
- **Draft / publish / revisions:** page edits are saved to a draft that visitors never see. Publishing stores the previous live
  version in Version history; restoring a page version puts it back into the draft for review. Services, projects, posts,
  industries and menus keep a version on every edit.
- **Media:** drag-and-drop upload, search, categories, alt text. Images are checked by their real file type, auto-rotated,
  stripped of EXIF, and converted to responsive WebP (480/960/1600 px) when `sharp` is available.

### Roles

| Role | Access |
|---|---|
| Super Administrator | everything, including users |
| Administrator | pages, content, media, projects, enquiries, applications, settings, menus, logs (not users) |
| Content Editor | pages, content, SEO, media |
| Project Manager | projects, categories, media |
| Enquiry Manager | enquiries, job openings, applications |

### Security model

bcrypt (cost 12) passwords; 15-minute access JWT and 7-day rotating refresh token in HTTP-only cookies (refresh cookie
limited to `/api/auth`); refresh-token reuse revokes every session; double-submit CSRF token on all state-changing admin
requests; account lock after 5 failed sign-ins for 15 minutes plus per-IP rate limits; role checks on every endpoint;
Mongo-operator stripping and `javascript:`/`data:` URL rejection on all saved content; uploads validated by magic bytes
(SVG is not accepted); resumes are never served publicly; custom HTML blocks need an Administrator; every admin action is
written to the activity log. In production the server refuses to start without 32+ character JWT secrets.

## Not built / known limits

- Nested rows and columns inside blocks (blocks are a flat, reorderable list; "Two columns" covers the common case).
- Page content for services, projects, posts etc. is edited in their admin forms, not in the visual editor.
- No server-side rendering: titles and meta tags are set in the browser. Add pre-rendering before relying on search traffic.
- Scheduled publication applies when a page is not yet live; changes to a live page publish immediately.
- Backups are the shell scripts below, not a button in the admin.
- Phase 2 was written without being able to install packages or run MongoDB here, so it has been syntax-checked and its
  pure logic unit-tested but not run end to end. Expect to fix small integration issues on first run.

## Content notes

The existing site (phoenixenterprise.co) could not be fetched when this was built, so no real logo, copy,
contact details or photos are included. Everything seeded is neutral starter copy taken from the project brief:
no client names, certifications, years of experience or project figures were invented. Sample projects are flagged
`isPlaceholder` and labelled on the site. The three statistics (10 service lines, 7 project categories,
6 industries) are counts taken from the brief. Empty contact fields are hidden until real values are entered.

## First sign-in

Create the first Super Administrator (any time, safe to re-run to reset a password):

```bash
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='a-long-password-1' ADMIN_NAME='Your Name' npm run create-admin -w backend
# on the server:
docker compose run --rm -e ADMIN_EMAIL=you@example.com -e ADMIN_PASSWORD='a-long-password-1' backend node src/scripts/create-admin.js
```

Then open `/admin/login`. Production cookies are `Secure`, so the site must be served over HTTPS.

## Local development

Requires Node 20+ and a running MongoDB.

```bash
cp .env.example .env          # for local use set MONGODB_URI=mongodb://127.0.0.1:27017/phoenix
npm install
npm run seed                  # inserts starter content; never overwrites existing documents
npm run dev:api               # http://localhost:5000
npm run dev:web               # http://localhost:5173 (proxies /api to the backend)
```

`npm run seed -w backend -- --reset` replaces seeded documents with the file contents (refused in production
unless `--force`). Type-check the frontend with `npm run typecheck -w frontend`.

## Production on a Linux VPS (e.g. Hetzner)

1. Point your domain's DNS A record at the server. Install Docker and the compose plugin.
2. `cp .env.example .env` and set `DOMAIN`, `SITE_URL`, `LETSENCRYPT_EMAIL`, strong Mongo and JWT secrets.
   Keep the password in `MONGODB_URI` identical to `MONGO_ROOT_PASSWORD`.
3. `docker compose build`
4. `docker compose up -d mongo backend frontend`
5. `docker compose run --rm backend node src/seed/seed.js`, then create the first admin (see *First sign-in*)
6. `./scripts/init-letsencrypt.sh` (creates a temporary cert, starts nginx, obtains the real certificate).
   The `certbot` service then renews automatically.
7. `docker compose up -d`; check `https://<domain>/api/health`.

Open only ports 80 and 443 in the firewall. MongoDB is not published to the host.

## Backup and restore

```bash
./scripts/backup.sh                        # writes backups/<timestamp>/ (database + uploads), keeps 14
./scripts/restore.sh backups/<timestamp>   # asks for confirmation, then overwrites
```

Run `backup.sh` nightly from cron, and copy `backups/` off the server.

## API summary (public)

`GET /api/site`, `/pages/:slug`, `/services[/:slug]`, `/projects?category=&q=&status=&featured=`, `/projects/:slug`,
`/project-categories`, `/industries[/:slug]`, `/blogs?type=news|insight`, `/blogs/:slug`, `/testimonials`, `/clients`,
`/faqs`, `/jobs[/:slug]`, `POST /enquiries`, `POST /careers/apply` (multipart), `GET /health`.

## Notices, tenders and editable listing pages

- **Notices** and **Tenders** are managed under Admin → Content. Attachments (PDF, DOCX, XLSX, 15 MB max) are uploaded in the Media library and attached from the notice or tender form. Open tenders show as closed automatically after their closing date; notices can hide themselves after an expiry date.
- Public pages: `/notices`, `/notices/:slug`, `/tenders`, `/tenders/:slug`. Both are in `sitemap.xml`. Add them to the header or footer under Navigation menus.
- Every listing page (services, projects, industries, careers, contact, FAQs, news, insights, notices, tenders) is now a CMS page made of a **Page header** block and a **Live list** block. Open any of them with `?edit=1` (or the Edit Website button). They are created automatically on first visit or by `npm run seed`.
- The editor's "Add to this page" dialog offers **sections** (several blocks at once) as well as single blocks. New blocks: Page header, Live list, Notice strip.
- Detail pages (a single service, project, notice and so on) are still edited through their admin forms.

## Page builder: sections, reusable sections, templates, visibility

- **Section (columns)** block: a container with 1–3 columns. Use “Add to column” inside it to place any other block. Sections hold blocks one level deep; their children move, duplicate and delete with them. It also has an optional anchor id for `/page#id` links.
- **Reusable sections:** select a block in the editor and choose “Save as reusable section…”. Add it to other pages from “Add to this page”. It is linked, not copied: editing the original (Admin → Reusable sections → Edit visually) updates every page. Saved sections are stored as non-indexed pages with `template: 'section'`.
- **Page templates:** Admin → Pages → “New from template” (service page, project showcase, landing page, capability statement, tenders & notices hub). Templates use placeholder wording only; they start as drafts.
- **Visibility** (Style & layout tab): show from / hide after dates, and hide on mobile or desktop. Hidden blocks stay in the editor with an amber label.
- **Construction blocks:** capabilities/equipment, safety record (figures are entered by you, nothing is pre-filled), timeline, before/after slider and downloads.

### More construction blocks
- **Certifications & compliance:** certificate cards with optional badge image and downloadable copy. Starts empty.
- **Photo gallery (lightbox):** filter buttons from the categories you enter; full-screen viewer with arrow keys and Esc.
- **Project facts panel:** label and value pairs; blank values are hidden.
- **Quote request wizard:** four steps (service, size, location and timing, contact). Submits to Enquiries with source `quote-wizard`; size and timeline options are editable.
- **Project map:** add latitude and longitude to a project (Admin → Projects). Visitors pick a project to see it on OpenStreetMap. Needs outbound access to openstreetmap.org from the visitor's browser.
- **Tender calendar:** month grid of tender closing dates linking to each tender.

## Tender and notice alerts, bidder questions, approval

- **Closing soon / countdown:** open tenders closing within 7 days get a "Closing soon" tag; the tender page shows a live countdown.
- **Bidder questions:** each open tender has an "Ask about this tender" form. Questions arrive in Admin → Enquiries with the tender reference in the message and source `tender:<slug>`.
- **Email alerts:** visitors subscribe on the notices and tenders pages (or with the "Email alerts sign-up" block) and confirm by email (double opt-in). Tick "Email subscribers when this goes live" on a notice or tender; it is sent once, after the item is live (scheduled items are picked up within 5 minutes). Every email has an unsubscribe link. Manage people under Admin → Email subscribers.
- **Email is off until configured.** Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` and `SITE_URL` in `.env`, then rebuild the backend (`nodemailer` is a new dependency). Until then, subscribers are stored unconfirmed and nothing is sent. After enabling email, use "Send pending confirmations" on the subscribers page.
- **Approval step** (notices, tenders, news/insights): only `admin` and `super_admin` can make content live. When anyone else saves something as Published or Scheduled, it is stored as "Awaiting approval", and an administrator approves it from the list. Editing an item that is already live also sends it back for approval, which takes it offline until approved.

## Vendors, careers tracking, case studies, crawler pages, deployment

- **Vendor registration:** the `/vendor-registration` page (created automatically) has a form with up to 5 PDF/DOC/DOCX documents. Review them under Admin → Vendor registrations (statuses: new, under review, approved, rejected). Files are stored outside the public uploads folder and are checked by content, not just by file name.
- **Careers:** applicants get a reference (e.g. `PE-1A2B3C4D5E`) and can check progress on the Careers page with their email. A "Join our talent pool" form accepts general applications (flagged "Talent pool" in admin). Admin statuses: new, reviewed, shortlisted, interview, selected, rejected.
- **Case studies:** projects have optional Challenge, Solution, Outcome and extra facts fields; they appear on the project page when filled in.
- **Crawler pages:** search and link-preview bots get server-rendered titles, descriptions, Open Graph tags, JSON-LD and page text from `/prerender/...`. The bundled nginx does this automatically (bots only, page URLs only). If you use a host nginx in front of the containers, add the same `map` and `location /__prerender/` pieces from `nginx/templates/default.conf.template`, pointing at the backend port.
- **CI and deployment:** `.github/workflows/ci.yml` checks the backend, type-checks and builds the frontend. `.github/workflows/deploy.yml` deploys over SSH by running `scripts/deploy.sh` on the server (backup, pull, rebuild, health check, automatic rollback). Set these repository secrets: `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY`, `DEPLOY_KNOWN_HOSTS`, `DEPLOY_PATH`. Automatic deploys on every push need the repository variable `DEPLOY_ON_PUSH=true`; otherwise use Actions → Deploy → Run workflow.

## News articles

Each post supports a **Featured** tick (shown large at the top of the list), cover alt text and caption, photos inside the article (add them under "Photos inside the article", then put `[[image 1]]`, `[[image 2]]` … on their own line in the content), an end-of-article photo gallery with a viewer, tags, related stories (matched by tag) and WhatsApp / LinkedIn / copy-link sharing.

## Page editor: adding blocks

Use **+ Add block** in the bottom editor bar (adds at the end), the **+** button between blocks, or **+ Add your first block** on an empty page.
