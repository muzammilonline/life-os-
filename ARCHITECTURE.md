# Architecture: how this project works, end to end

This is a guided tour of the codebase, written for someone learning full-stack Next.js. It explains **what happens when**, **which file does it**, and **why it's built that way**. Every path is relative to the project root.

If you only have ten minutes, read sections 1 and 2, then jump to [section 12 (study order)](#12-how-to-read-this-codebase-a-study-order).

---

## Contents

1. [The big picture](#1-the-big-picture)
2. [Folder map](#2-folder-map)
3. [Five request flows, traced through the code](#3-five-request-flows-traced-through-the-code)
4. [Next.js App Router concepts used here](#4-nextjs-app-router-concepts-used-here)
5. [Server Components vs Client Components](#5-server-components-vs-client-components)
6. [Data layer: Drizzle ORM + Neon PostgreSQL](#6-data-layer-drizzle-orm--neon-postgresql)
7. [Authentication: cookies, sessions and the proxy](#7-authentication-cookies-sessions-and-the-proxy)
8. [Forms, validation and Server Actions](#8-forms-validation-and-server-actions)
9. [Styling: Tailwind CSS v4](#9-styling-tailwind-css-v4)
10. [Motion: Three.js + GSAP without hurting performance](#10-motion-threejs--gsap-without-hurting-performance)
11. [Reminders: cron, Resend, Twilio and idempotency](#11-reminders-cron-resend-twilio-and-idempotency)
12. [How to read this codebase: a study order](#12-how-to-read-this-codebase-a-study-order)
13. [Exercises: extend it yourself](#13-exercises-extend-it-yourself)
14. [Glossary](#14-glossary)

---

## 1. The big picture

```
                         ┌──────────────────────── Next.js server (Node.js) ─────────────────────────┐
 Browser                 │                                                                            │
 ───────                 │  src/proxy.ts ── runs first for /admin/* : no valid cookie → redirect      │
  GET /  ───────────────▶│                                                                            │
                         │  App Router renders React Server Components (RSC)                          │
  ◀── HTML (static shell)│   layout.tsx → page.tsx → ProfilePanel (static)                           │
  ◀── streamed HTML/RSC  │                        └→ <Suspense> Dashboard  (reads session cookie)     │
                         │                               │                                            │
  hydrates "islands":    │                               ▼                                            │
  TodoList, GsapReveal,  │                     src/db/queries.ts  ("use cache" + cacheTag)           │
  AmbientScene (Three.js)│                               │  Drizzle ORM builds SQL                    │
                         │                               ▼                                            │
  click checkbox ───────▶│  Server Action toggleTodo() ─ src/app/actions.ts                          │
   (POST, RPC-style)     │      requireOwner() → db.update() → updateTag("todos")                     │
                         │                               │                                            │
                         │  Route Handler /api/cron/reminders ◀── scheduler (Vercel Cron / cron-job)  │
                         │      src/lib/notify/reminders.ts → Resend (email) / Twilio (SMS)           │
                         └───────────────────────────────┬────────────────────────────────────────────┘
                                                         │ HTTPS (HTTP driver) / WebSocket (transactions)
                                                         ▼
                                              Neon serverless PostgreSQL
```

There are three kinds of server entry points, and almost everything is one of them:

| Entry point           | What it is                                                            | Examples                                                       |
| --------------------- | --------------------------------------------------------------------- | -------------------------------------------------------------- |
| **Pages and layouts** | React Server Components that render HTML                              | `src/app/page.tsx`, `src/app/admin/(protected)/food/page.tsx`  |
| **Server Actions**    | Functions marked `"use server"` that the browser can call like an API | `src/app/actions.ts`, `src/app/admin/(protected)/*/actions.ts` |
| **Route Handlers**    | Plain HTTP endpoints (`GET`/`POST` functions)                         | `src/app/api/cron/reminders/route.ts`                          |

Plus one thing that runs **before** all of them: `src/proxy.ts` (called "middleware" in older Next.js versions).

---

## 2. Folder map

```
src/
├── proxy.ts                 Runs before /admin/* requests: redirect if not signed in
├── app/                     ROUTES. Folder names become URLs (App Router)
│   ├── layout.tsx           Root HTML shell: fonts, icon font, <main>, footer
│   ├── globals.css          Tailwind v4 design system (tokens + custom utilities)
│   ├── page.tsx             "/": split screen (profile + dashboard)
│   ├── actions.ts           Server Action: toggleTodo (home dashboard)
│   ├── admin/
│   │   ├── actions.ts       Server Actions: login, logout
│   │   ├── login/           "/admin/login": page + client form
│   │   └── (protected)/     Route GROUP: parentheses = not part of the URL
│   │       ├── layout.tsx   Admin shell (sidebar) + <Suspense> around pages
│   │       ├── page.tsx     "/admin" overview
│   │       ├── food/        "/admin/food": page.tsx + actions.ts
│   │       ├── medicines/   "/admin/medicines"
│   │       ├── appointments/[kind]/   "/admin/appointments/job|personal" (dynamic segment)
│   │       ├── vacations/   "/admin/vacations"
│   │       └── todos/       "/admin/todos"
│   └── api/cron/reminders/route.ts   The reminder job endpoint
├── components/              UI, grouped by feature
│   ├── profile/  dashboard/  admin/  admin/forms/  three/  motion/  ui/  layout/
├── db/                      DATABASE
│   ├── schema.ts            Tables, enums, constraints (source of truth)
│   ├── index.ts             Read client (Neon HTTP driver)
│   ├── tx.ts                Transaction client (Neon WebSocket pool)
│   ├── queries.ts           Cached reads for the home dashboard
│   ├── admin-queries.ts     Uncached, authorized reads for /admin
│   ├── seed.ts · load-env.ts
├── lib/                     LOGIC with no UI
│   ├── session.ts · session-token.ts · auth.ts     Authentication
│   ├── validation.ts        zod schemas + form helpers
│   ├── time.ts              Timezone formatting/conversion
│   ├── options.ts           Labels for enum selects
│   ├── notify/              reminders.ts (engine), email.ts (Resend), sms.ts (Twilio)
│   ├── images.ts · utils.ts · admin-actions.ts
├── data/
│   ├── profile.ts           YOUR profile, edited by hand
│   └── sample-dashboard.ts  Demo data for signed-out visitors
└── types/dashboard.ts       View-model types shared by queries, cards and sample data
drizzle/                     Generated SQL migrations
scripts/hash-password.ts     CLI to create the admin password hash
```

---

## 3. Five request flows, traced through the code

### Flow A: a visitor opens the home page `/`

1. **Proxy:** `src/proxy.ts` has `matcher: ["/admin/:path*"]`, so it **doesn't run** for `/`.
2. **Root layout:** `src/app/layout.tsx` renders `<html>`, loads the Geist fonts with `next/font`, links the Material Symbols subset, and wraps the page in `<main>` + `<Footer>`.
3. **Page:** `src/app/page.tsx` is a **Server Component**. Its code runs only on the server and none of it ships to the browser. It renders:
   - `<ProfilePanel>` (`src/components/profile/profile-panel.tsx`), which reads the static `src/data/profile.ts`. Because nothing here depends on the request, Next.js **prerenders it at build time** into the "static shell". That's the ◐ (Partial Prerender) symbol in the `pnpm build` output.
   - `<Suspense fallback={<DashboardSkeleton/>}><Dashboard/></Suspense>`. The skeleton goes into the static shell, and `Dashboard` **streams in** afterwards.
4. **Dashboard:** `src/components/dashboard/dashboard.tsx` calls `isOwner()` from `src/lib/session.ts`, which reads the `lifeos_session` cookie. Reading cookies is request-specific, which is exactly why this component must sit inside `<Suspense>`.
   - **Signed out:** it uses `sampleDashboard` (`src/data/sample-dashboard.ts`). No database query runs and no private data is exposed.
   - **Signed in:** it calls `getDashboardData()` in `src/db/queries.ts`.
5. **Queries:** each function in `queries.ts` starts with `"use cache"`, `cacheTag("food")` (etc.) and `cacheLife("minutes")`. The first call runs SQL through Drizzle; later calls reuse the cached result until it expires or a write calls `updateTag("food")`. Rows are converted into view models (`src/types/dashboard.ts`) with dates already formatted in `OWNER_TIMEZONE` (`src/lib/time.ts`).
6. **Cards:** `src/components/dashboard/bento-grid.tsx` lays out the six cards (`food-card.tsx`, `medicines-card.tsx`, ...). They're Server Components, so they also ship **zero JavaScript**.
7. **Hydration:** the browser receives HTML first (fast first paint), then the JS for the few **Client Components** ("islands"):
   - `TodoList` (checkbox interaction)
   - `GsapReveal` (entrance animation)
   - `AmbientScene` (Three.js background, loaded lazily), `ViewFilter` (filter tabs), `Tilt` (hover tilt)

### Flow B: the owner ticks a todo on the home page

1. `src/components/dashboard/todo-list.tsx` (a Client Component) handles `onChange`.
2. It calls `applyOptimistic(...)` from React's `useOptimistic`, so the checkbox flips **immediately** before the server answers.
3. Inside `startTransition`, it calls `toggleTodo(id, done)`. That function lives in `src/app/actions.ts`, marked `"use server"`. The browser doesn't get the function's code; it gets a reference, and calling it sends a `POST` to the server. That's a **Server Action**.
4. On the server, `toggleTodo`:
   1. calls `requireOwner()` (never trust the client)
   2. validates input with zod
   3. runs `db.update(todos)...`
   4. calls `updateTag("todos")`
5. `updateTag` expires the cached `getTodos()` result. Next.js re-renders the affected Server Components and sends the fresh output back in the same response. The optimistic state is replaced by real data.
6. If the action throws, the optimistic change is rolled back automatically and the component shows an error message.

### Flow C: signing in

1. `GET /admin/food` without a cookie. `src/proxy.ts` calls `verifySessionToken`, gets `null`, and redirects to `/admin/login?next=/admin/food`.
2. `src/app/admin/login/page.tsx` renders `<LoginForm>` (`login-form.tsx`, a Client Component that uses `useActionState`).
3. Submitting calls the `login` Server Action in `src/app/admin/actions.ts`, which:
   1. validates email/password with zod
   2. runs `verifyCredentials()` (`src/lib/auth.ts`): a bcrypt comparison against `ADMIN_PASSWORD_HASH`, plus a timing-safe email comparison
   3. on failure, waits 600 ms and returns `{ error }`. The form re-renders with the message, and the email field keeps its value.
   4. on success, calls `startSession()` (`src/lib/session.ts`). That signs a JWT with `jose` (`src/lib/session-token.ts`) and sets an **httpOnly, sameSite=lax** cookie (also `secure` in production).
   5. calls `redirect(safeNext(next))`. `safeNext` only allows `/admin…` paths, which prevents an **open redirect** (`?next=https://evil.com`).

### Flow D: saving a form in `/admin`

Example: editing a food routine.

1. `src/app/admin/(protected)/food/page.tsx` reads `searchParams.edit`, loads the list and the item being edited (`src/db/admin-queries.ts`, which calls `requireOwner()` first), and renders `<AdminSection>` with the list and a `<FoodForm>`.
2. `src/components/admin/forms/food-form.tsx` uses `<EntityForm>` (`src/components/admin/entity-form.tsx`). EntityForm calls the `saveFood` Server Action through `useActionState`.
3. `saveFood` (`src/app/admin/(protected)/food/actions.ts`):
   1. `requireOwner()`
   2. `readForm(formData, …)` turns `FormData` into a plain object, collecting checkbox groups into arrays (`src/lib/validation.ts`)
   3. `foodSchema.safeParse(...)`. If invalid, it **returns** `{ fieldErrors }` and the form shows them under each field.
   4. insert or update via Drizzle
   5. `updateTag("food")` refreshes the home dashboard's cached data
   6. `redirect("/admin/food?saved=<id>")`. The new URL re-renders the page, shows "Saved", and remounts a fresh empty form (the form's `key` includes `saved`).

### Flow E: the scheduler sends reminders

1. Every 5 minutes, Vercel Cron (configured in `vercel.json`) or an external scheduler calls `/api/cron/reminders` with `Authorization: Bearer $CRON_SECRET`.
2. `src/app/api/cron/reminders/route.ts` compares the header against `CRON_SECRET` in constant time and calls `runReminders()`.
3. `src/lib/notify/reminders.ts`:
   1. finds due occurrences with one SQL query
   2. **claims** each occurrence × channel atomically in `notification_log`
   3. sends through `src/lib/notify/email.ts` (Resend) or `src/lib/notify/sms.ts` (Twilio)
   4. records `sent` or `failed`

   Section 11 explains the idempotency.

---

## 4. Next.js App Router concepts used here

### File-based routing

| File         | Meaning                                                                        | Example                                                                       |
| ------------ | ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| `page.tsx`   | A URL's UI                                                                     | `src/app/admin/(protected)/todos/page.tsx` → `/admin/todos`                   |
| `layout.tsx` | UI that wraps every page below it and persists across navigations              | `src/app/admin/(protected)/layout.tsx` (admin sidebar)                        |
| `route.ts`   | An HTTP endpoint instead of a page                                             | `src/app/api/cron/reminders/route.ts`                                         |
| `(folder)`   | **Route group**: organizes files and shares a layout without adding to the URL | `(protected)` gives admin pages a sidebar but keeps `/admin/login` outside it |
| `[folder]`   | **Dynamic segment**: the value arrives in `params`                             | `appointments/[kind]` → `/admin/appointments/job`                             |
| `proxy.ts`   | Runs before routes are matched (formerly `middleware.ts`)                      | `src/proxy.ts`                                                                |

Pages receive typed props through global helpers that Next.js generates, so there's nothing to import:

```ts
export default async function Page({
  params,
  searchParams,
}: PageProps<"/admin/appointments/[kind]">) {
  const { kind } = await params; // params and searchParams are Promises in Next 15+
}
```

### Cache Components, partial prerendering and `<Suspense>`

`next.config.ts` enables `cacheComponents: true`. This is the most important concept in the repo:

- **By default, everything is prerendered** at build time into a static HTML shell.
- Anything that depends on the **request** can't be prerendered: cookies, headers, `searchParams`, `params`, the current time, uncached database reads. Such code **must be inside a `<Suspense>` boundary**. The boundary's `fallback` goes into the static shell, and the real content is streamed in at request time.
- If you forget, `pnpm build` fails with a "blocking prerender" error. That happened once during development: `usePathname()` in the admin nav. The fix is in `src/app/admin/(protected)/layout.tsx`, which wraps `<AdminNav>` in Suspense with a non-highlighted fallback.

Where this shows up:

| File                                   | Request-time thing                                        | Boundary                                                      |
| -------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------- |
| `src/app/page.tsx`                     | `Dashboard` reads the session cookie                      | `<Suspense fallback={<DashboardSkeleton/>}>`                  |
| `src/app/admin/(protected)/layout.tsx` | pages read cookies + searchParams; nav reads the pathname | Suspense around `{children}`, `<SignedInAs>` and `<AdminNav>` |
| `src/app/admin/login/page.tsx`         | `useSearchParams()` in the form                           | Suspense around `<LoginForm>`                                 |

### Caching data: `"use cache"`, `cacheTag`, `cacheLife`, `updateTag`

`src/db/queries.ts`:

```ts
export async function getTodos() {
  "use cache";            // the result is cached (keyed by function + arguments)
  cacheTag("todos");      // label it so writes can invalidate it
  cacheLife("minutes");   // also expire on a schedule (keeps "today"/"overdue" fresh)
  ...
}
```

- Writes call `updateTag("todos")` from Server Actions (`src/app/actions.ts`, `src/app/admin/(protected)/todos/actions.ts`). The next read fetches fresh data ("read-your-own-writes").
- A `"use cache"` function **can't read cookies**. That's why `Dashboard` checks the session _outside_ and then calls the cached queries. It's also why admin reads (`src/db/admin-queries.ts`) are deliberately **uncached**: they must authorize per request, and the owner should always see the latest data.
- Time-relative facts ("is this today?") are computed **in SQL** with `now()`. Calling `new Date()` inside cached or prerendered code would freeze a build-time value, and the React lint rule `react-hooks/purity` flags `Date.now()` in render (that came up once in the appointments page).

### Server Actions

A function in a file starting with `"use server"` becomes callable from the browser:

- Import it into a Client Component and call it (`toggleTodo` in `todo-list.tsx`), or pass it to `useActionState` (`EntityForm`, `LoginForm`), or use it as `<form action={...}>` (the sign-out button in the admin layout).
- `.bind(null, id)` pre-fills arguments: `deleteFood.bind(null, row.id)` in `food/page.tsx`. Bound arguments travel through the browser and **can be tampered with** (Next.js only encrypts _closed-over variables_). That's why every action re-checks them: `uuidSchema.parse(id)` plus `requireOwner()`.
- **Security rule:** a Server Action is a public endpoint. Anyone can POST to it. Every action here starts with `requireOwner()`, and the proxy is _not_ relied on.

### Route Handlers

`src/app/api/cron/reminders/route.ts` exports `GET` and `POST`. Route Handlers are dynamic (run per request) by default. It returns JSON with `Response.json(...)`.

### Other Next.js features in use

- **`next/font`** (`layout.tsx`): self-hosted Geist fonts, no layout shift.
- **`next/image`** (`profile-panel.tsx`, `vacations-card.tsx`): responsive, optimized images. `next.config.ts` → `images.remotePatterns` allows only Unsplash URLs built by `unsplash()` in `src/lib/images.ts`.
- **`next/dynamic` with `ssr: false`** (`src/components/three/ambient-scene-lazy.tsx`): loads Three.js only in the browser.
- **Metadata** (`export const metadata`): titles per page, and a `robots: noindex` for admin pages.
- **`redirect()` / `notFound()`** from `next/navigation`: used in actions, `requireOwner()`, and the `[kind]` page.

---

## 5. Server Components vs Client Components

**Default = Server Component.** It runs on the server only, can `await` the database directly, and ships no JS. You **opt in** to the browser with `"use client"` at the top of a file. A client file can't import server-only code. Many files import `"server-only"` so a mistake becomes a build error.

Client Components in this repo, and why each one needs the browser:

| File                                                 | Why it's a Client Component                                          |
| ---------------------------------------------------- | -------------------------------------------------------------------- |
| `components/dashboard/todo-list.tsx`                 | `useOptimistic`, `useState`, click handlers                          |
| `components/motion/gsap-reveal.tsx`                  | GSAP animates real DOM nodes after mount                             |
| `components/three/ambient-scene.tsx`                 | WebGL canvas, `useFrame`, window pointer + visibility listeners      |
| `components/motion/tilt.tsx`                         | GSAP `quickTo` hover tilt, pointer listeners                         |
| `components/dashboard/view-filter.tsx`               | Filter tab state, GSAP Flip layout transitions                       |
| `components/three/ambient-scene-lazy.tsx`            | `next/dynamic(..., { ssr: false })` is only allowed in client files  |
| `components/admin/entity-form.tsx` and `forms/*.tsx` | `useActionState`, form submission, the medicine doses editor's state |
| `components/admin/delete-button.tsx`                 | `window.confirm` + `useTransition`                                   |
| `components/admin/admin-nav.tsx`                     | `usePathname()` to highlight the current section                     |
| `app/admin/login/login-form.tsx`                     | `useActionState`, `useSearchParams()`                                |

**Patterns worth noticing:**

- **Server parents pass data to client children as props.** `TodosCard` (server) passes `items` to `TodoList` (client). Only that small island ships JS.
- **Server Components can be passed _through_ Client Components as `children`.** `GsapReveal` (client) wraps the server-rendered `ProfilePanel` and `BentoGrid` without turning them into client code.
- **Don't export plain data from a `"use client"` file to the server.** The server receives a _client reference_, not the value. `ADMIN_SECTIONS` was moved to `components/admin/sections.ts` for exactly this reason.
- **Keep secrets server-side.** Env vars without the `NEXT_PUBLIC_` prefix never reach the browser. Credentials are read only in `src/lib/auth.ts`, `session-token.ts` and `notify/*`.

---

## 6. Data layer: Drizzle ORM + Neon PostgreSQL

### Schema as code: `src/db/schema.ts`

- `pgEnum` defines Postgres enums (`meal_type`, `appointment_kind`, `notify_channel`, ...).
- `pgTable` defines tables. Shared helpers keep them consistent: `id()`, `timestamps` (with `$onUpdate` for `updated_at`), `channels()` (an enum **array**: `{}` means no reminders), and `daysOfWeek()` (a `smallint[]` where 0 = Sunday, matching Postgres `EXTRACT(DOW ...)`).
- **CHECK constraints** protect data even if app code has a bug. Examples: `end_date >= start_date`; `done` must agree with `completed_at`; days must be within 0–6.
- **Indexes** support the common queries, and a **unique index** on `notification_log` powers reminder idempotency (section 11).
- Types come for free: `typeof foodRoutines.$inferSelect` (a row) and `$inferInsert` (an insert payload). See `src/db/admin-queries.ts` and `src/db/seed.ts`.

### Migrations

`pnpm db:generate` compares `schema.ts` to the last snapshot in `drizzle/meta/` and writes SQL (e.g. `drizzle/0000_init.sql`). `pnpm db:migrate` applies it. `drizzle.config.ts` points drizzle-kit at the schema and loads `.env.local` via `src/db/load-env.ts`, because drizzle-kit runs outside Next.js.

### Two database clients

| Client | File              | Driver                                                  | Used for                                                                                                                      |
| ------ | ----------------- | ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `db`   | `src/db/index.ts` | Neon **HTTP** (`drizzle-orm/neon-http`)                 | Single queries: all reads and simple writes. Fast and stateless, ideal for serverless.                                        |
| `txDb` | `src/db/tx.ts`    | Neon **WebSocket Pool** (`drizzle-orm/neon-serverless`) | **Interactive transactions**, which HTTP can't do. Used by `saveMedicine` to update a medicine and diff its doses atomically. |

Both import `"server-only"`. `seed.ts` builds its own client because it runs as a plain Node script.

### Query style

- The **query builder** gives type-safe SQL:
  ```ts
  db.select({...}).from(todos).where(eq(todos.done, false)).orderBy(asc(todos.dueDate))
  ```
- The **`sql` template tag** handles anything Postgres-specific, with automatic parameterization (no SQL injection):
  ```ts
  sql`EXTRACT(DOW FROM now() AT TIME ZONE ${tz})::smallint`;
  ```
- **`db.execute(sql\`...\`)`** runs raw queries: the admin counts and the reminder engine's `WITH ... UNION ALL` query.

### Timezones (`src/lib/time.ts`)

Timestamps are stored as `timestamptz`, an absolute instant. Human wall-clock times (meal at 08:00) are stored as `time`, plus the owner's timezone (`OWNER_TIMEZONE`, default `Asia/Dubai`):

- **Display:** `Intl.DateTimeFormat` with `timeZone` (`formatInstant`, `formatClock`, `formatDay`).
- **"Today" in Dubai:** computed in SQL with `(now() AT TIME ZONE tz)::date` (`src/db/queries.ts`).
- **Forms:** `<input type="datetime-local">` has no timezone. `fromZonedInputValue("2026-12-20T15:00", "Asia/Dubai")` produces the instant 11:00 UTC, and `toZonedInputValue` converts back for the edit form. Both are DST-safe.

---

## 7. Authentication: cookies, sessions and the proxy

The design is **defense in depth**: three layers, each sufficient on its own for its job.

| Layer                | File                                    | Role                                                                                                                                                                                        |
| -------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Proxy             | `src/proxy.ts`                          | Fast, optimistic redirect: no valid cookie on `/admin/*` sends you to `/admin/login`, and a signed-in visit to the login page goes to `/admin`. Good UX, but **not** the security boundary. |
| 2. Data Access Layer | `src/lib/session.ts` → `requireOwner()` | Called at the top of **every** admin read (`src/db/admin-queries.ts`) and **every** Server Action. This is the real authorization check.                                                    |
| 3. Database          | (single-tenant)                         | Nothing private is readable without going through layers 2 or 1.                                                                                                                            |

**Pieces:**

- **`session-token.ts`** signs and verifies an HS256 JWT with `jose`. Its subject is the admin email, and it expires in 7 days. A token is valid only if it is signed with `SESSION_SECRET`, unexpired, **and** issued to the current `ADMIN_EMAIL`. This module has no bcrypt, so the proxy stays light.
- **`auth.ts`** holds `verifyCredentials()`. It runs bcrypt **even when the email is wrong**, so response timing doesn't reveal which part was wrong, and compares emails with `timingSafeEqual`. The hash is stored base64-encoded because a raw bcrypt hash (`$2b$12$...`) would be mangled by `.env` variable expansion (`$2b` looks like a variable).
- **`session.ts`**:
  - `getSession()` is wrapped in React's `cache()`, so many components can ask during one request and the cookie is verified only once.
  - `startSession()` / `endSession()` set and delete the cookie. The cookie is **httpOnly** (JavaScript can't read it), **sameSite=lax** (basic CSRF protection), and **secure** in production.
- **Server Action origin checks:** Next.js also verifies that action requests come from the same origin.

---

## 8. Forms, validation and Server Actions

```
<FoodForm> (client)
   └ <EntityForm action={saveFood}>   useActionState(saveFood, null)
        └ fields from components/admin/fields.tsx (TextField, DaysField, ChannelsField…)
               │ submit → FormData
               ▼
saveFood(prevState, formData)  (server)
   requireOwner()
   readForm()  →  foodSchema.safeParse()  ──invalid──▶ return { fieldErrors } ──▶ errors shown under fields
   attemptWrite(db.insert/update)         ──DB error─▶ return { message }
   updateTag("food");  redirect("/admin/food?saved=<id>")
```

Things to learn from this:

- **One schema, many guarantees.** `src/lib/validation.ts` defines zod schemas that trim, coerce (`"30"` → `30`), normalize (`""` → `null`, dedupe and sort days), and cross-check fields (`.refine(end >= start)`). The DB CHECK constraints are the second line of defense.
- **`useActionState` + manual submit.** React 19 resets forms that use the `action` prop after submitting, which would wipe what you typed when validation fails. `EntityForm` instead submits in `onSubmit` with `startTransition(() => formAction(data))`, so fields keep their values.
- **Remount to reset.** After a successful save, the redirect changes `?saved=`, and the form's `key` (`${id}-${saved}`) changes too, so React mounts a fresh form.
- **Nested data.** The medicine form's intake times are client state (`DosesEditor` in `medicine-form.tsx`), serialized into a hidden `doses` JSON field and validated with `.pipe(z.array(doseSchema))`. The server _diffs_ doses by id inside a transaction (`medicines/actions.ts`) instead of deleting and re-inserting them. That keeps each dose's id stable, which matters because reminder idempotency is keyed on it.
- **Enum labels are type-checked.** `src/lib/options.ts` uses `satisfies Record<EnumValue, string>`, so adding a DB enum value without a label is a type error. It imports the schema **type-only**, which is safe in client bundles.

---

## 9. Styling: Tailwind CSS v4

Tailwind v4 is **CSS-first**: there is no `tailwind.config.js`. Everything is in `src/app/globals.css`:

- **`@theme { --color-accent: …; }`** defines design tokens. Each `--color-*` becomes utilities automatically: `text-accent`, `bg-surface`, `border-border`, `bg-accent/20` (opacity modifier).
- **`@utility glass { … }`** defines a custom utility used like any class. This repo defines `glass` (blur + hairline border), `bento` (responsive grid: 1 → 2 → 6 columns), `eyebrow`, `input`, `btn`, `btn-primary|ghost|danger`, and `btn-sm`.
- Responsive and state variants work on custom utilities too, e.g. `xl:col-span-3` and `hover:border-border-strong`.
- **Gotcha:** the order of custom utilities in the output isn't guaranteed. So `btn` sets only border _width/style_, and each variant sets border _color_. Otherwise, a `border` shorthand could override the variant's color.
- **`cn()`** (`src/lib/utils.ts`) = `clsx` (conditional classes) + `tailwind-merge` (later conflicting classes win), used for `className` props.
- **Prettier** with `prettier-plugin-tailwindcss` sorts classes (`pnpm format`).
- Light theme: `color-scheme: light` keeps native date/time pickers light. Text tokens (`foreground`, `muted`) meet WCAG AA on white `card` and slate-50 `surface`. The `glass` utility is the card surface: frosted on desktop, near-opaque on smaller screens (see section 10). Inputs are 16px on phones so iOS Safari doesn't zoom on focus.

---

## 10. Motion: Three.js + GSAP without hurting performance

### Ambient 3D background: `src/components/three/ambient-scene.tsx`

1. **One canvas for the whole page.** `page.tsx` mounts it once: `fixed inset-0 -z-10 pointer-events-none`, so it sits behind every card and never takes a click. There is no other WebGL context on the page.
2. **Load it last and only in the browser.** `ambient-scene-lazy.tsx` uses `next/dynamic(..., { ssr: false })`. Three.js (~150 KB+) isn't part of the initial bundle or the server render. The plain page background shows until it fades in (or forever, if WebGL is unavailable).
3. **The scene** (React Three Fiber, plain geometry, no extra libraries): a dotted globe (`<points>` on a Fibonacci sphere: 900 points, 520 on narrow screens), a faint low-poly wireframe shell, and three orbit rings with satellites ("daily cycle" and "travel").
4. **Colour shifts:**
   - The accent follows the active dashboard tab (`src/lib/dashboard-view.ts`): indigo for All, emerald for Today, sky for Schedule, amber for Trips.
   - The hemisphere light follows the time of day in Dubai: dawn, day, dusk or night, re-checked every 10 minutes.
   - In `useFrame`, colours ease toward their targets with `color.lerp`, so a change fades over about a second.
5. **Parallax:** the canvas ignores pointer events, so a `window` `pointermove` listener writes the cursor position to a ref; React never re-renders on mouse moves. `MathUtils.damp` eases the tilt. Damping is frame-rate independent, so it feels the same at 60 or 144 Hz.
6. **Cap the cost:**
   - `dpr={[1, 1.5]}`, `powerPreference: "low-power"`, no HDR environment map.
   - `frameloop` is `"never"` while the tab is hidden (`visibilitychange`), `"demand"` (one static frame) with reduced motion, otherwise `"always"`.
   - On unmount, R3F disposes the renderer, geometries and materials, and every listener removes itself.
7. **Legibility:** on desktop, cards are frosted (`glass` = 78% card colour + `backdrop-filter: blur`). Below 1024px they are 96% opaque with no blur, because blurring over a moving canvas costs GPU time on every frame.

### Card tilt: `src/components/motion/tilt.tsx`

`GlassCard` and the bio panel are wrapped in `<Tilt>`. `gsap.quickTo` creates one reusable tween per axis (`rotationX`, `rotationY`, with `transformPerspective`), and pointer moves only retarget it. It is enabled through `gsap.matchMedia` only for `(hover: hover) and (pointer: fine)` with motion allowed, so touch screens get a static card.

### Filter tabs: `src/components/dashboard/view-filter.tsx`

- `BentoGrid` wraps each card in a slot with `data-views` (e.g. `"today schedule"`). The tabs (All · Today · Schedule · Trips) show or hide slots directly in the DOM; data and server state are never touched.
- **GSAP Flip:** `Flip.getState()` records every slot's box, the slots are toggled, then `Flip.from()` animates each card from its old box to its new one. Leaving cards fade out and arriving ones fade in.
- Filtered views switch the desktop grid to 2 columns (`.bento[data-filtered]` in `globals.css`).
- The active-tab pill slides with `gsap.to`.

### Todo feedback: `src/components/dashboard/todo-list.tsx`

The existing `onChange` also calls `playTick()`: an `elastic.out` pop on the checkbox and a fading glow around the row. A progress bar tweens `scaleX` to the share of todos done, and glows when all are done. The saving logic (optimistic update + Server Action) is unchanged.

### GSAP entrance: `src/components/motion/gsap-reveal.tsx`

1. `useGSAP` (from `@gsap/react`) scopes selectors to the component's ref and reverts animations on unmount, so there are no leaks.
2. `gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", …)`: animations are only created when motion is allowed.
3. **No flash of content.** Server HTML is visible before JS loads, so animating "from opacity 0" would flash. Instead, `globals.css` hides `[data-reveal]` elements up front, _only_ under `prefers-reduced-motion: no-preference`, and GSAP animates them to visible. A `<noscript>` style in `layout.tsx` un-hides them if JS is off.
4. **Streaming-safe.** The dashboard streams in later inside Suspense, so it has its **own** `GsapReveal` (in `dashboard.tsx`) that runs when that content mounts. A single wrapper higher up would have run before the cards existed and left them hidden.
5. Only `opacity` and `transform` are animated, the cheapest properties for the browser. `clearProps: "transform"` removes leftover transforms afterwards.

---

## 11. Reminders: cron, Resend, Twilio and idempotency

The hard part of scheduled notifications isn't sending them. It's sending each one **exactly once**, even when the scheduler retries, two runs overlap, or a send fails halfway.

### Step 1: what's due? (`findDue` in `src/lib/notify/reminders.ts`)

One SQL query builds a list of _occurrences_, each an `(item, instant)` pair:

- **Food and medicine doses** are recurring wall-clock times. The query takes yesterday, today and tomorrow in Dubai (`generate_series`), keeps days whose weekday is in `days_of_week`, and converts `local_date + time_of_day` to an instant with `AT TIME ZONE 'Asia/Dubai'`. Medicines are also filtered by start/end dates and `active`.
- **Appointments**: `starts_at - remind_minutes_before`, status `scheduled` only.
- Rows with an empty `channels` array are skipped.
- Only occurrences in the window **(now − 15 min, now + 1 min]** are kept. That tolerates late or skipped runs without sending stale reminders hours later.

### Step 2: claim before sending (`claim`)

```sql
INSERT INTO notification_log (source_type, source_id, occurrence_at, channel, status, attempts)
VALUES (…, 'pending', 1)
ON CONFLICT (source_type, source_id, occurrence_at, channel)          -- the unique index
DO UPDATE SET status = 'pending', attempts = notification_log.attempts + 1
  WHERE notification_log.status = 'failed' AND notification_log.attempts < 3
RETURNING id;
```

- **First time:** the row is inserted and an `id` comes back, so this run owns the reminder.
- **Already sent or in progress:** there's a conflict and the `WHERE` is false, so **no row** comes back and this run skips it.
- **Previously failed with retries left:** the row is re-claimed and `attempts` increments.
- Postgres makes this one statement atomic. With four concurrent runs, exactly one gets the row; the tests did exactly that.

### Step 3: send and record

- `sendEmail` (Resend SDK) also passes an **`Idempotency-Key`** (`reminder-<logId>`), so even an ambiguous retry (timeout after Resend accepted the email) is de-duplicated by Resend.
- `sendSms` calls Twilio's REST API with `fetch`. Only one endpoint is needed, so the Twilio SDK would be dead weight. It has a 10-second timeout.
- Success sets `status='sent'` and `sent_at`. An error sets `status='failed'` and stores the error text.
- **Unconfigured channels** are skipped _before_ claiming, so they don't burn retries or create log rows.
- A row stuck in `pending` (the server crashed mid-send) is never retried: **at-most-once** delivery. A missed reminder is better than a double dose.

### Why the key includes `occurrence_at`

A daily meal at 08:00 produces a new occurrence every day, so each gets its own log row. If you reschedule an appointment, its occurrence instant changes, so it gets a fresh reminder. An unchanged item never repeats.

### The endpoint: `src/app/api/cron/reminders/route.ts`

- It only runs with `Authorization: Bearer $CRON_SECRET`, compared via SHA-256 digests and `timingSafeEqual`.
- `?dryRun=1` lists due occurrences without claiming or sending, which is handy for debugging.
- It's triggered by Vercel Cron (`vercel.json`, Pro plan) or any external scheduler. See README §7.

---

## 12. How to read this codebase: a study order

Read in this order. Each step builds on the previous one. Time estimates assume you open the files and follow the imports.

**Stage 1: foundations (30 min)**

1. `package.json`: scripts and dependencies; know what's installed.
2. `next.config.ts`: `cacheComponents`, image rules.
3. `src/app/globals.css`: the design system (tokens + utilities).
4. `src/app/layout.tsx`: the root HTML shell.
5. `src/data/profile.ts`, then `src/components/profile/profile-panel.tsx`: the simplest data → UI path, with no database.

**Stage 2: the database (45 min)**

6. `src/db/schema.ts`: every table, enum and constraint.
7. `drizzle/0000_init.sql`: the SQL that schema produced. Compare the two.
8. `src/db/index.ts` and `src/db/tx.ts`: the two clients and why.
9. `src/db/seed.ts`: inserting typed data, upserts.
10. `src/lib/time.ts`: timezone helpers (used everywhere after this).

**Stage 3: the home page (60 min)**

11. `src/types/dashboard.ts`: the view-model shapes.
12. `src/db/queries.ts`: cached reads, SQL "today" logic, mapping rows to view models.
13. `src/app/page.tsx` → `src/components/dashboard/dashboard.tsx` → `bento-grid.tsx` → one card (e.g. `food-card.tsx`): Server Components and Suspense.
14. `src/components/dashboard/todo-list.tsx` + `src/app/actions.ts`: a Client Component calling a Server Action with optimistic UI.
15. `src/components/motion/gsap-reveal.tsx`, `tilt.tsx`, `src/components/dashboard/view-filter.tsx`, `src/components/three/ambient-scene-lazy.tsx`, `ambient-scene.tsx`: client-only enhancements.

**Stage 4: authentication (45 min)**

16. `src/lib/session-token.ts` → `src/lib/auth.ts` → `src/lib/session.ts`.
17. `src/proxy.ts`.
18. `src/app/admin/actions.ts` + `src/app/admin/login/*`.

**Stage 5: admin CRUD (60 min)**

19. `src/lib/validation.ts` and `src/lib/options.ts`.
20. `src/db/admin-queries.ts`: authorized, uncached reads.
21. `src/components/admin/entity-form.tsx`, `fields.tsx`, `admin-section.tsx`.
22. Simplest section end to end: `src/app/admin/(protected)/todos/page.tsx` + `actions.ts` + `components/admin/forms/todo-form.tsx`.
23. Hardest section: medicines (`medicines/actions.ts` transaction + `medicine-form.tsx` doses editor), then appointments (`[kind]` dynamic route + timezone conversion).
24. `src/app/admin/(protected)/layout.tsx`: Suspense placement and the sign-out form.

**Stage 6: background work (30 min)**

25. `src/lib/notify/email.ts`, `sms.ts`.
26. `src/lib/notify/reminders.ts`: read the header comment, then `findDue` → `claim` → `runReminders`.
27. `src/app/api/cron/reminders/route.ts` and `vercel.json`.

---

## 13. Exercises: extend it yourself

Each exercise touches every layer. Do them in order.

1. **Add a field.** Give todos a `tags text[]` column: schema → `pnpm db:generate` → migrate → zod schema → form field → list display.
2. **Add a dashboard card.** "Water intake" with a daily goal: new table, cached query with `cacheTag("water")`, card component, bento placement, admin section (copy the todos section).
3. **Add a reminder source.** Make vacations send a reminder 1 day before `start_date`: add `'vacation'` to the `notification_source` enum (migration), add a branch to the `UNION ALL` in `findDue`, and a message in `buildMessage`.
4. **Daily digest.** A second cron route that emails one summary of today's meals, doses and appointments. Reuse the `notification_log` claim with `source_type = 'digest'` and the date as the occurrence.
5. **Harden login.** Add rate limiting per IP (e.g. a small table of attempts) to the `login` action.

---

## 14. Glossary

- **RSC (React Server Component):** a component rendered on the server. Its code never ships to the browser.
- **Client Component:** a component marked `"use client"`. It's rendered on the server for the initial HTML, then **hydrated** (made interactive) in the browser.
- **Hydration:** React attaching event handlers and state to server-rendered HTML.
- **Static shell / PPR:** the prerendered part of a page, served instantly. Dynamic parts stream into `<Suspense>` holes.
- **Server Action:** a server function the client can call. It travels as a POST request.
- **Route Handler:** a `route.ts` file exporting HTTP method functions.
- **Proxy (middleware):** code that runs before routing, for redirects and rewrites.
- **DAL (Data Access Layer):** functions that authorize and then fetch data (`admin-queries.ts`, `requireOwner`).
- **Idempotent:** doing it twice has the same effect as doing it once.
- **Upsert:** insert, or update if the row exists (`ON CONFLICT DO UPDATE`).
- **Optimistic UI:** show the expected result immediately, then reconcile with the server's answer.
- **E.164:** international phone format, `+<country code><number>`.
