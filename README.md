# Pankaj Jyoti Sports Academy — Backend

API + Admin Panel + Database for **Pankaj Jyoti Sports Academy**.
Built on **Cloudflare Worker + D1 (SQLite)** — free tier. The frontend
(`../frontend`) calls this backend; the Admin Panel UI is served from here.

## What it does

- **API** (`src/index.js`, every `/api/*` route):
  `GET /api/content` (public site data) · `POST /api/admissions` ·
  `POST /api/tournament-registrations` · `POST /api/orders` ·
  `POST /api/student-login` · admin login / dashboard / lists / save / delete /
  content / gallery upload / payments / enrol.
- **Admin Panel** (`public/admin.html` + `admin.js`, served at `/admin`):
  Dashboard (8 stat cards, 6-month Admissions & Fees chart, Recent Payments) ·
  Edit Website (academy name, tagline, hero, about, contact, WhatsApp, email,
  address, UPI ID — Save goes live at once) · Students (login code, fee
  reminder, Mark Paid) · Admissions (Enroll as Student) · Fees & Payments
  (record UPI/Cash payment) · Tournaments (approve/reject registrations +
  Events Calendar) · Classes & Timing (also Programs + Fee Plans) · Coaches ·
  Uniform Shop (products + orders) · Gallery Upload · Settings (change admin
  password).
- **Database** (`schema.sql`, `migrations/0001_init.sql`): D1 tables for
  site content, programs, classes, fee plans, coaches, tournaments, events,
  products, gallery photos, students, admissions, payments, tournament
  registrations, orders. Seeded with 4 programs, 5 classes, 3 fee plans
  (₹1,500 / ₹2,500 / ₹3,500), 3 coaches, 3 tournaments, 2 events, 3 products,
  5 gallery photos.
- **CORS** is enabled for the frontend origin (preflight `OPTIONS` + reflected
  `Access-Control-Allow-Origin`). Lock it down with the optional
  `FRONTEND_ORIGIN` secret (see below).

## Admin login

Open `https://<your-backend-url>/admin`. Login is password-only — no Gmail,
no OTP. The password comes from the **`ADMIN_PASSWORD` Cloudflare secret**
(step 4 below). It is **not** written in this repo anywhere. After the first
login, change it in **Settings → Change Admin Password** (new password is
stored as a SHA-256 hash in D1, never as plain text).

## Files

| File | What it is |
|---|---|
| `src/index.js` | Worker entrypoint + all API routes + CORS |
| `public/admin.html` / `admin.js` / `admin.css` | Admin Panel UI |
| `public/assets/logo.png` | Academy crest (maroon & gold) |
| `schema.sql` | Full D1 schema + seed data |
| `seed.sql` | Seed data only (re-runnable) |
| `migrations/0001_init.sql` | Same schema, for `wrangler d1 migrations apply` |
| `wrangler.toml` | Worker `pankaj-jyoti-sports-academy-backend`, D1 binding `DB`, assets binding `ASSETS` |

## 1. Run locally

```bash
cd backend
npm install
cp .dev.vars.example .dev.vars   # then fill in ADMIN_PASSWORD (your choice)
npm run db:migrate:local         # creates the local D1 database + tables + seed
npm run dev                      # http://localhost:8787  (admin at /admin)
```

`.dev.vars` is git-ignored — never commit it.

## 2. Push to GitHub

```bash
cd backend
git init
git add .
git commit -m "Pankaj Jyoti Sports Academy — backend"
git branch -M main
git remote add origin https://github.com/<your-github-username>/pankaj-jyoti-sports-academy-backend.git
git push -u origin main
```

(Create the empty repo `pankaj-jyoti-sports-academy-backend` on github.com
first. This repo and the frontend repo are separate on purpose.)

## 3. Create the D1 database (once)

```bash
npx wrangler login               # log in to Cloudflare in the browser
npm run db:create                # prints a database_id
```

Paste that `database_id` into `wrangler.toml` (replace
`PASTE_DATABASE_ID_HERE`), commit and push.

## 4. Create the tables + seed data on Cloudflare

```bash
npm run db:migrate:remote
npm run db:seed:remote           # only if the migration did not seed already
```

## 5. Set the admin password (secret — required)

```bash
npx wrangler secret put ADMIN_PASSWORD
# type your chosen admin password when asked, then press Enter.
```

Use the password the academy already uses for its admin panel, so staff keep
the same login. Nobody can read it back from Cloudflare; change it anytime
with the same command, or from Admin Panel → Settings.

Optional — lock CORS to the frontend only:

```bash
npx wrangler secret put FRONTEND_ORIGIN
# type the frontend URL, e.g. https://pankaj-jyoti-sports-academy-frontend.pages.dev
```

## 6. Deploy

```bash
npm run deploy
```

You get a URL like:

```
https://pankaj-jyoti-sports-academy-backend.<your-subdomain>.workers.dev
```

Copy that URL into the **frontend** `config.js` (`window.PJSA_API_BASE`),
then deploy the frontend. Check it works:

```bash
curl https://<your-backend-url>/api/content | head -c 300
# open https://<your-backend-url>/admin in the browser and log in
```

Every `git push` does **not** auto-deploy the Worker — run `npm run deploy`
again after changes (or add a GitHub Action with a Cloudflare API token).

## Google Drive — read this before promising it

Gallery Upload in the Admin Panel saves the photo **in the D1 database** and
shows it in the public gallery at once. Real Google Drive auto-sync is **not**
part of this free setup: it needs the academy's Google account to sign in and
approve access, which cannot be done with a password in code. Workaround used
here: keep the academy's photos in a Google Drive folder as a backup, and
upload the same photos through Admin Panel → Gallery Upload. Contact email
for the academy: `asdfgaadil7549@gmail.com`.

## Notes

- No "Muse" branding anywhere in the site or the admin panel.
- Gallery photos must be under ~1 MB each (they are stored in D1). For large
  photo libraries later, move uploads to Cloudflare R2 — the API has one place
  to change (`POST /api/admin/gallery` in `src/index.js`).
- If the admin password is ever lost, set it again with
  `npx wrangler secret put ADMIN_PASSWORD` and then change it in Settings.
