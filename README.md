# Personal Website + Life OS Dashboard

A clean, light-themed personal site with a private "Life OS" dashboard. The left panel is your public profile. The right panel is a bento grid of your food routine, medicines, job and personal appointments, vacation plans and todos. An `/admin` area manages everything, and scheduled email/SMS reminders keep you on track.

**Stack:** Next.js 16 (App Router, Cache Components) · React 19 · TypeScript · Tailwind CSS v4 · Drizzle ORM · Neon PostgreSQL · Three.js (`@react-three/fiber`) · GSAP · Resend · Twilio

> New to the codebase? Read [`ARCHITECTURE.md`](./ARCHITECTURE.md). It walks through how every piece works and suggests an order to read the files in.

---

## Contents

1. [Quick start](#1-quick-start)
2. [Environment variables](#2-environment-variables)
3. [Editing your profile](#3-editing-your-profile-srcdataprofilets)
4. [Database: migrations and seeding](#4-database-migrations-and-seeding)
5. [Admin login](#5-admin-login)
6. [Email and SMS reminders](#6-email-and-sms-reminders)
7. [Scheduling the reminder job](#7-scheduling-the-reminder-job)
8. [Deploying to Vercel](#8-deploying-to-vercel)
9. [Scripts](#9-scripts)
10. [Troubleshooting](#10-troubleshooting)

---

## 1. Quick start

**Prerequisites:** Node.js 22 or newer, [pnpm](https://pnpm.io), and a free [Neon](https://neon.tech) Postgres database.

```bash
pnpm install                    # use pnpm only; don't run npm install
cp .env.example .env.local      # then fill it in (section 2)
pnpm db:migrate                 # create the tables
pnpm db:seed                    # optional: sample data
pnpm hash-password "a-strong-password"   # paste the output into .env.local
pnpm dev                        # http://localhost:3000
```

- `/` shows your profile. Signed out, the dashboard shows **sample data**. Signed in, it shows your real data.
- `/admin/login` is where you sign in. You then manage everything at `/admin`.

---

## 2. Environment variables

All configuration lives in `.env.local`. It is git-ignored, so never commit it. `.env.example` lists every variable with comments. On Vercel, add the same variables under **Project → Settings → Environment Variables**.

| Variable              | Required      | What it is                                                                                                                   |
| --------------------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`        | ✅            | Neon **pooled** connection string (Neon dashboard → Connection Details → "Pooled connection").                               |
| `ADMIN_EMAIL`         | ✅            | The email you sign in with (not case-sensitive).                                                                             |
| `ADMIN_PASSWORD_HASH` | ✅            | Output of `pnpm hash-password "<password>"`. It's a bcrypt hash, **base64-encoded** so the `$` signs survive `.env` parsing. |
| `SESSION_SECRET`      | ✅            | 32+ random characters used to sign the session cookie. `pnpm hash-password` prints one for you.                              |
| `OWNER_TIMEZONE`      | —             | IANA timezone for dashboard times and reminders. Default `Asia/Dubai`.                                                       |
| `NOTIFY_EMAIL_TO`     | for email     | Where email reminders go.                                                                                                    |
| `RESEND_API_KEY`      | for email     | From [resend.com](https://resend.com) → API Keys.                                                                            |
| `RESEND_FROM`         | for email     | A sender on a domain you verified in Resend, e.g. `Life OS <reminders@yourdomain.com>`.                                      |
| `NOTIFY_SMS_TO`       | for SMS       | Your phone number in E.164 format, e.g. `+971501234567`.                                                                     |
| `TWILIO_ACCOUNT_SID`  | for SMS       | Twilio Console → Account Info.                                                                                               |
| `TWILIO_AUTH_TOKEN`   | for SMS       | Twilio Console → Account Info.                                                                                               |
| `TWILIO_FROM`         | for SMS       | Your Twilio phone number (E.164), or a Messaging-capable sender.                                                             |
| `CRON_SECRET`         | for reminders | A long random string. The reminder endpoint only runs when called with `Authorization: Bearer <CRON_SECRET>`.                |
| `SITE_URL`            | —             | Your site's public URL (e.g. `https://you.vercel.app`).                                                                      |

Generate random secrets with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Email and SMS are independent. Leave a channel's variables empty and it's simply skipped.

---

## 3. Editing your profile (`src/data/profile.ts`)

The profile panel and the site's `<title>` and description are generated from one typed file, **`src/data/profile.ts`**. There's no CMS: you edit the file, save, and the page updates (instantly in `pnpm dev`, or on your next deploy).

### Step by step

1. Open `src/data/profile.ts`.
2. Edit the `profile` object at the bottom:

```ts
export const profile: Profile = {
  name: "Your Name",
  role: "Full-Stack Developer", // shown under your name
  location: "Dubai, UAE", // optional; delete the line to hide it
  bio: "One or two sentences about you.",
  avatar: { kind: "local", src: "/avatar.jpg" }, // see "Avatar" below
  skills: ["TypeScript", "Next.js", "PostgreSQL"],
  socials: [
    { label: "GitHub", href: "https://github.com/your-handle", icon: "github" },
    {
      label: "LinkedIn",
      href: "https://www.linkedin.com/in/your-handle",
      icon: "linkedin",
    },
    { label: "Email", href: "mailto:you@example.com", icon: "mail" },
  ],
  posts: [
    {
      title: "How I built my Life OS",
      href: "https://your-blog.com/life-os",
      date: "Dec 2026",
    },
  ],
};
```

3. Run `pnpm typecheck`. TypeScript tells you if a field is missing or misspelled.
4. Commit and deploy.

### Avatar: three options

| Option                           | How                                                                                                                                                                                                                                                                                     |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Your own photo (recommended)** | Put a square image in `public/`, e.g. `public/avatar.jpg`, and set `avatar: { kind: "local", src: "/avatar.jpg" }`. The path starts at `public/`, so don't include `public` in it.                                                                                                      |
| **An Unsplash photo**            | Open the photo on unsplash.com, right-click the image → _Copy image address_. The URL looks like `https://images.unsplash.com/photo-1494790108377-be9c29b29330?...`. Use only the part after `photo-` and before `?`: `avatar: { kind: "unsplash", id: "1494790108377-be9c29b29330" }`. |
| **No photo**                     | `avatar: null` shows your initials on a gradient.                                                                                                                                                                                                                                       |

Don't paste full image URLs from other sites. The app only allows images it can safely optimize: local files, and Unsplash URLs built by `src/lib/images.ts`.

### Other fields

- **`skills`**: any list of strings, shown as chips. An empty list `[]` hides the section.
- **`socials`**: `icon` must be one of `"github" | "linkedin" | "x" | "mail" | "globe"`. Use `globe` for any other website. Links open in a new tab (except `mailto:`).
- **`posts`**: optional list of articles, shown under "Writing". `[]` hides it.

> **Importing from another source:** `profile.ts` is plain TypeScript, so you can generate the object from anything (a JSON export, a script) as long as the result matches the `Profile` type at the top of the file. The simplest import is to paste your values in by hand.

---

## 4. Database: migrations and seeding

The schema is defined in TypeScript in **`src/db/schema.ts`**, and SQL migrations are generated from it into `drizzle/`.

```bash
pnpm db:migrate     # apply pending migrations to DATABASE_URL
pnpm db:seed        # upsert sample rows (safe to re-run; dates re-anchor to today)
pnpm db:studio      # browse and edit data in your browser
```

**Changing the schema:**

1. Edit `src/db/schema.ts`.
2. `pnpm db:generate --name describe_change` writes a new SQL file to `drizzle/`. This works offline.
3. **Read the generated SQL**, then run `pnpm db:migrate`.
4. Commit both the schema change and the migration file.

Don't use `drizzle-kit push`. Migrations keep production and local databases in sync and reviewable.

The seed overwrites only its own sample rows, which have fixed ids. Your own data is untouched, but re-running it resets the sample rows' values.

---

## 5. Admin login

There is exactly one admin (you). Credentials come from environment variables, so there's no users table and no sign-up page.

1. `pnpm hash-password "your-password"` (at least 8 characters). It prints:
   ```
   ADMIN_PASSWORD_HASH=JDJiJDEy...
   SESSION_SECRET=...          # only needed if you don't have one yet
   ```
2. Paste those lines, plus `ADMIN_EMAIL=you@example.com`, into `.env.local`.
3. Restart `pnpm dev` and sign in at `/admin/login`.

Sessions last 7 days. **To sign out everywhere,** change `SESSION_SECRET`. Changing `ADMIN_EMAIL` also invalidates existing sessions. To change your password, generate a new hash and replace `ADMIN_PASSWORD_HASH`.

---

## 6. Email and SMS reminders

Items can have reminders. Turn on **Email** and/or **SMS** in the item's admin form:

| Item                       | When the reminder fires                                                         |
| -------------------------- | ------------------------------------------------------------------------------- |
| Food routine               | At the meal's time, on its selected days                                        |
| Medicine                   | At each intake time, on that time's days, between the start and end dates       |
| Job / personal appointment | `Remind (min before)` minutes before the start, while the status is _Scheduled_ |

All times are in `OWNER_TIMEZONE` (default `Asia/Dubai`).

**The reminder job** is a protected endpoint, `/api/cron/reminders` (GET or POST). Each call sends whatever is due right now. A scheduler should call it every 5 minutes (section 7).

**No duplicates, guaranteed.** Every send is recorded in the `notification_log` table, keyed by _item + occurrence time + channel_. A database unique index makes "claim this reminder" atomic, so repeated, overlapping or concurrent runs can never send the same reminder twice. Failed sends are retried up to 3 times. If the item changes (say an appointment is rescheduled), the new time counts as a new occurrence and gets its own reminder.

**Catch-up window:** a run sends reminders that fell due in the **last 15 minutes**. If your scheduler is down for longer, those reminders are skipped rather than arriving late.

### Setting up Resend (email)

1. Create an account at [resend.com](https://resend.com) and **add and verify your domain** (Domains → Add, then add the DNS records it shows).
2. Create an API key (API Keys → Create).
3. Set `RESEND_API_KEY`, `RESEND_FROM` (an address on the verified domain) and `NOTIFY_EMAIL_TO`.

> Without a domain, Resend's test sender `onboarding@resend.dev` can only email the address you signed up with. That's fine for trying it out.

### Setting up Twilio (SMS)

1. Create an account at [twilio.com](https://www.twilio.com) and buy, or use the trial, phone number.
2. Copy **Account SID** and **Auth Token** from the Console into `TWILIO_ACCOUNT_SID` and `TWILIO_AUTH_TOKEN`.
3. Set `TWILIO_FROM` (your Twilio number) and `NOTIFY_SMS_TO` (your phone, E.164).

> Trial accounts can only text **verified** numbers (Console → Phone Numbers → Verified Caller IDs). Some countries, including the UAE, require a registered Sender ID or have extra rules. Check Twilio's country guidelines if messages don't arrive.

### Testing reminders locally

```bash
# 1. Set CRON_SECRET (and Resend/Twilio vars) in .env.local, then run pnpm dev.
# 2. In /admin, create a food routine at a time 1–2 minutes ago with Email on.

# Preview what's due (claims and sends nothing):
curl -H "Authorization: Bearer $CRON_SECRET" "http://localhost:3000/api/cron/reminders?dryRun=1"

# Send for real:
curl -X POST -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/reminders

# Run it again: the same reminder now reports "already-handled", and nothing is re-sent.
```

The JSON response lists each reminder with a status: `sent`, `failed` (with the error), `already-handled`, or `skipped` (that channel isn't configured).

---

## 7. Scheduling the reminder job

Something has to call the endpoint every few minutes. Pick one:

### Option A: Vercel Cron (Vercel **Pro** plan)

`vercel.json` already schedules it every 5 minutes:

```json
{ "crons": [{ "path": "/api/cron/reminders", "schedule": "*/5 * * * *" }] }
```

Set `CRON_SECRET` in your Vercel environment variables. Vercel automatically sends it as the `Authorization: Bearer` header.

> ⚠️ **Vercel Hobby (free) only allows crons that run once a day.** A deployment with the 5-minute schedule above **fails on Hobby**. On Hobby, delete `vercel.json` (or its `crons` entry) and use option B.

### Option B: an external scheduler (works on any plan)

Use a free service such as [cron-job.org](https://cron-job.org) (or any cron runner):

- **URL:** `https://<your-domain>/api/cron/reminders`
- **Method:** `POST` (GET also works)
- **Schedule:** every 5 minutes
- **Header:** `Authorization: Bearer <your CRON_SECRET>`

Keep the interval at **15 minutes or less**, because of the catch-up window in section 6.

---

## 8. Deploying to Vercel

1. Push the repo to GitHub and import it in Vercel. The framework (Next.js) and package manager (pnpm) are detected automatically.
2. Add every variable from section 2 under **Settings → Environment Variables** (Production and Preview).
3. Run `pnpm db:migrate` against your production `DATABASE_URL` before the first deploy, and again whenever you add a migration.
4. Deploy, then set up reminders scheduling (section 7).

---

## 9. Scripts

| Command                             | What it does                                             |
| ----------------------------------- | -------------------------------------------------------- |
| `pnpm dev`                          | Dev server at http://localhost:3000                      |
| `pnpm build` / `pnpm start`         | Production build / serve it                              |
| `pnpm lint` · `pnpm typecheck`      | ESLint · TypeScript checks                               |
| `pnpm format` · `pnpm format:check` | Prettier (with Tailwind class sorting)                   |
| `pnpm db:generate`                  | SQL migration from `src/db/schema.ts` (offline)          |
| `pnpm db:migrate`                   | Apply migrations to `DATABASE_URL`                       |
| `pnpm db:seed`                      | Upsert sample data                                       |
| `pnpm db:studio`                    | Browse the database                                      |
| `pnpm hash-password "<pw>"`         | Print `ADMIN_PASSWORD_HASH` and a fresh `SESSION_SECRET` |

Always run `pnpm build` before deploying. It catches Next.js prerendering errors that lint and typecheck can't.

---

## 10. Troubleshooting

| Problem                                                                 | Fix                                                                                                                                                                                                            |
| ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "Admin login isn't configured"                                          | `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH` and `SESSION_SECRET` must all be set (secret ≥ 32 chars). Restart `pnpm dev` after editing `.env.local`.                                                                  |
| Correct password rejected                                               | Paste the hash exactly as `pnpm hash-password` printed it (base64, no quotes needed).                                                                                                                          |
| Build error mentioning "blocking prerender" / "outside of `<Suspense>`" | Code that reads cookies, the URL or the current time must render inside a `<Suspense>` boundary. See ARCHITECTURE.md §4.                                                                                       |
| Reminder endpoint returns 401                                           | The header must be exactly `Authorization: Bearer <CRON_SECRET>`.                                                                                                                                              |
| Reminder shows `skipped`                                                | That channel's variables aren't all set (section 2).                                                                                                                                                           |
| No reminders arrive                                                     | Check that the item has Email/SMS turned on, is active or scheduled, and that the scheduler runs at least every 15 minutes. Then check Resend/Twilio logs and the `notification_log` table (`pnpm db:studio`). |
| CSS change not showing                                                  | Stop the server, delete `.next/`, and restart. OneDrive syncing can leave a stale cache.                                                                                                                       |
| `node`/`pnpm` not found in a new terminal (Windows)                     | Add `C:\Program Files\nodejs` to PATH, or restart the terminal.                                                                                                                                                |
