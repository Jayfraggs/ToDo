# ToDo

A full-stack to-do list web app built with Next.js, Supabase, and Tailwind CSS.

## What was built

- **Authentication:** Sign up, log in, log out, and profile editing/account deletion backed by Supabase Auth.
- **Multiple lists:** Create, inline rename, and delete lists (with a confirmation dialog warning that items will be deleted too). Each list shows its live open-item count in the sidebar and header.
- **Tasks:** Add, edit title/description/deadline in a details panel, toggle complete/incomplete (done items stay sorted below open ones with a strike-through and `Done` badge), and delete via a keyboard-reachable button.
- **Deadlines & overdue state:** Optional date/time deadlines per task, highlighted when overdue (re-evaluated every minute).
- **Dark mode:** Persistent light/dark toggle (`localStorage` key `theme`) with system-preference default and a pre-paint script to avoid flashing.
- **Responsive & accessible:** Works on mobile (360px+) and desktop, explicit `viewport` export, 44px mobile tap targets, 16px inputs, `role="dialog"` / Escape handling, `role="alert"` inline errors, and `focus-visible` rings.
- **End-to-end tests:** Playwright tests covering auth, lists, todos, dark mode, and cross-user isolation.
- **Health endpoint:** Public `GET /api/health` that performs a trivial query to keep a free Supabase project active and returns only `{ "ok": true }`.

## Stack and hosting

- **Framework:** Next.js 16 (App Router, `proxy.ts`), React 19, TypeScript
- **Styling:** Tailwind CSS 4 (semantic CSS variables, class-based dark mode)
- **Backend / Database:** Supabase Auth + Postgres with Row Level Security (RLS)
- **Testing:** Playwright + GitHub Actions CI
- **Hosting:** Vercel (recommended)

## Run locally

### Prerequisites

- Node.js 20+ and `npm`
- A Supabase account (free tier works)

### 1. Set up Supabase

1. Create a new project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New query**, paste the contents of `supabase/schema.sql`, and click **Run**.
3. Go to **Authentication → Sign In / Providers → Email** and turn **OFF** **Confirm email** so new users can sign up and land directly on `/dashboard`.
4. Go to **Project Settings → API** and copy your **Project URL** and **anon / publishable** key (never use the service-role key).

### 2. Configure environment variables

Copy `.env.example` to `.env.local` and fill in your values:

```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
TEST_EMAIL=test@example.com
TEST_PASSWORD=your-test-password
```

`TEST_EMAIL` and `TEST_PASSWORD` are only used by legacy Playwright tests that reuse an existing account.

### 3. Install and start

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Security notes

- **Passwords:** Handled entirely by Supabase Auth (salted/hashed); the app never stores or logs passwords.
- **Row Level Security (RLS):** Enabled on `profiles`, `lists`, and `todos` so users can only read and modify their own data. API routes also verify `supabase.auth.getUser()` and check ownership.
- **No service-role key:** Only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are used.
- **Secrets via env vars:** `.env*` files are gitignored (only `.env.example` is committed). API routes return generic error messages instead of raw database errors.

## Tests

Install Playwright's Chromium browser once if needed:

```bash
npx playwright install chromium
```

Run the test suite locally (starts `npm run dev` automatically when `BASE_URL` is unset):

```bash
npx playwright test --project=chromium
```

Run against a deployed URL:

```bash
BASE_URL=https://your-app.vercel.app npx playwright test --project=chromium
```

- **Isolation tests (`e2e/isolation.spec.ts`):** Uses two separate signed-up browser contexts (User A and User B) to verify User B gets `404` when reading, updating, or deleting User A's lists/todos, sees no data at `/dashboard/<A list id>`, and that signed-out requests get `401` (with `/dashboard` redirecting to `/login`).
- **Feature tests (`e2e/features.spec.ts`):** Covers list rename, delete confirmation Cancel, live open counts, duplicate signup error, empty-field validation errors, and dark mode persistence across reloads.
- **CI (`.github/workflows/ci.yml`):** Runs `npx playwright test --project=chromium` on pushes and PRs to `main`. Required secrets: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Optional secrets (legacy fixed-account tests only): `TEST_EMAIL`, `TEST_PASSWORD`.

## Deployment

1. Push the repository to GitHub and import it into Vercel.
2. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in Vercel **Settings → Environment Variables** (Production and Preview).
3. Deploy the app.
4. In Supabase **Authentication → URL Configuration**, set:
   - **Site URL:** `https://<your-app>.vercel.app`
   - **Redirect URLs:** `https://<your-app>.vercel.app/**` and `http://localhost:3000/**`

## Test account

- **Email:** `TEST_ACCOUNT_EMAIL`
- **Password:** `TEST_ACCOUNT_PASSWORD`

## Known issues / limitations

- Free Supabase projects pause after inactivity (hit `/api/health` or open the app periodically to keep the project active).
- Email confirmation and password reset are not implemented.
- Switching away from a list and back in the dashboard remounts `TodoView` from the initial server-loaded `initialTodosByList` snapshot rather than a live client cache.
- Account deletion relies on a `delete_user` RPC function in Supabase (`supabase/schema.sql` must be checked/updated if you need that RPC in a fresh project).
