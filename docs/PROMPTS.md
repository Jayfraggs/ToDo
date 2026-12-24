# To-Do App: Agent Prompt Pack

Goal: take the supplied repo (Next.js 16 + Supabase + Tailwind 4) to a judged-ready submission for the "To-Do List Web App" brief, spending as few tokens as possible.

Facts here come from a read of the code and README, not from running the app. The agent must verify each claim with a quick grep before acting on it.

## How to use (token rules)

1. Put this file in the repo at `docs/PROMPTS.md` (delete it before submitting if you like). Then tell the agent only: `Run Prompt N from docs/PROMPTS.md.` Do not paste the whole pack each time.
2. Paste the **Ground rules** block into `CLAUDE.md` (or your agent's rules file) once.
3. Run prompts in order. `/clear` between prompts. Each prompt names the files it needs, so the agent should not explore the repo.
4. Commit after each prompt. If a prompt fails twice, stop and paste only the error output back to me, not whole files.
5. Prompts 1 to 7 are required. S1 is the only stretch worth doing.

---

## Human steps A: Supabase (do before Prompt 1, no AI needed)

1. supabase.com -> New project. Save the DB password somewhere private.
2. SQL Editor -> paste the contents of `schema.sql` (provided with this pack) -> Run. It must finish with "Success".
3. Authentication -> Sign In / Providers -> Email: **turn OFF "Confirm email"**. (If left on, judges cannot sign up and use the app immediately.)
4. Project Settings -> API: copy the Project URL and the **anon/publishable** key only. Never use or copy the service-role key anywhere in this project.
5. In the repo root create `.env.local` with:
   ```
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   ```
6. Confirm `.gitignore` exists at the repo root and ignores `.env*` (Prompt 1 enforces this).

---

## Ground rules (paste into CLAUDE.md once)

```
Project: Next.js 16.1 (App Router, proxy.ts replaces middleware, route `params` are Promises), React 19, Tailwind 4, @supabase/ssr 0.9, Playwright. Do not downgrade or change versions.

Token discipline:
- Never read node_modules, lockfiles, .next, public/ images, or test-results.
- Use grep/ripgrep to locate code; open only the files a prompt names, only the needed line ranges when possible.
- Make surgical edits. No refactors, renames, formatting sweeps, or new dependencies unless the prompt says so.
- Do not paste whole files in your replies. Final reply per prompt: max 10 lines (what changed, commands run, anything unverified).
- After every prompt run: npx tsc --noEmit && npm run build. Fix failures before finishing. Do not run Playwright unless the prompt says so.
- If something in the prompt contradicts the code, trust the code, make the smallest sensible choice, and note it in the final reply.

Security rules (never violate):
- Never use or reference a Supabase service-role key. Only NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY exist.
- Never commit .env files, keys, or real credentials. Never log secrets or full Supabase error objects.
- Every API route authenticates with supabase.auth.getUser() and queries with the per-request user client so RLS applies.
- Do not return raw database error messages to the client; return generic messages.
```

---

## Prompt 1: Repo hygiene and API hardening

```
Task: hygiene and security hardening. Files you may need: .gitignore, .env.example, proxy.ts, lib/types.ts, components/login-form.tsx, app/api/lists/route.ts, app/api/lists/[id]/route.ts, app/api/todos/route.ts, app/api/todos/[id]/route.ts, app/api/profile/route.ts, app/dashboard/[listId]/page.tsx, app/dashboard/page.tsx, app/dashboard/layout.tsx.

1. Repo root must have a real `.gitignore` (the uploaded zip may be missing it). Create or merge so it ignores: /node_modules, /.next, /out, /build, .env*, !.env.example, *.pem, .vercel, *.tsbuildinfo, next-env.d.ts, /test-results, /playwright-report, /blob-report, /playwright/.cache, .DS_Store. If a `test-results/` folder is tracked, `git rm -r --cached` it.
2. Create `.env.example` with the two NEXT_PUBLIC_ variable names and placeholder values, plus TEST_EMAIL and TEST_PASSWORD placeholders (used only by tests).
3. Copy the provided `schema.sql` into `supabase/schema.sql` (the human will supply it; if absent, stop and say so).
4. Remove debug `console.log` calls (login-form logs a Supabase error object).
5. proxy.ts: add '/api/profile/:path*' and '/api/health' handling: profile must be in the matcher so unauthenticated calls get a 401 JSON; /api/health must stay public. Keep existing behavior otherwise.
6. API correctness, all routes:
   - Replace `error.message` in responses with generic messages ('Something went wrong'); keep status codes meaningful.
   - POST /api/lists: validate title is a string, trimmed length 1..100.
   - POST /api/todos: validate title is a string (trim, length 1..500) BEFORE calling .trim(); validate list_id is a string.
   - PATCH /api/todos/[id]: also validate deadline parses as a valid date when non-null; require at least one updatable field (else 400). Return 404 when no row was updated.
   - DELETE /api/todos/[id]: use `.delete().eq('id', id).select('id')`; check error (500) and return 404 if zero rows deleted; 204 on success.
   - DELETE /api/lists/[id]: remove the manual todos delete (the FK is ON DELETE CASCADE). Use `.delete().eq('id', id).select('id')`, 404 if zero rows, 204 otherwise.
   - NEW PATCH /api/lists/[id]: body { title }; validate string, trimmed length 1..100; `.update({title}).eq('id', id).select().single()`; 404 if not found; return the updated list.
7. app/dashboard/[listId]/page.tsx: verify that a list id the current user does not own results in notFound() (or redirect to /dashboard), never rendering another user's data. Fix if not.

Done when: tsc + build pass; `grep -rn "console.log" app components lib` is empty; `grep -rn "error.message" app/api` is empty.
```

## Prompt 2: Lists (rename, delete confirmation, open counts)

```
Task: close three required-feature gaps. Files: lib/types.ts, components/sidebar.tsx, components/dashboard-shell.tsx, components/todo-view.tsx, components/add-todo-form.tsx, app/dashboard/layout.tsx, app/dashboard/page.tsx, app/dashboard/[listId]/page.tsx, app/api/lists/route.ts. Locate where lists are loaded server-side with `grep -rn "from('lists')" app lib`.

A. Rename list
- Sidebar: a rename (pencil) button on each list row opens an inline input prefilled with the title. Enter saves, Escape cancels, blur cancels. Calls PATCH /api/lists/[id]. Empty or >100 chars shows an inline error and does not save. Update local state on success; the header title in todo-view must also update.

B. Delete confirmation
- Create `components/confirm-dialog.tsx`: role="dialog", aria-modal="true", aria-labelledby, Escape closes, click on backdrop cancels, focuses the Cancel button on open, returns focus on close. Props: open, title, message, confirmLabel, onConfirm, onCancel, busy.
- Deleting a list must go through it. Message names the list and states its items will be deleted too.
- Make list action buttons (rename, delete) visible on touch devices: `opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100`, minimum 44x44px hit area on mobile.

C. Open-item count per list
- Add `open_count: number` to the List type (default 0 where lists are created).
- Create ONE shared helper (e.g. lib/lists.ts) `getListsWithOpenCounts(supabase, userId)`: query lists ordered by created_at; query `todos` with `.select('list_id').eq('completed', false)` (RLS already scopes to the user); tally in JS. Use it in every place that loads lists (server pages and GET /api/lists).
- Show the count as a small badge on each sidebar row, and "N open" in the todo-view header. Count must update immediately (no refetch) when a todo is added, toggled, or deleted; pass a callback from dashboard-shell down to todo-view. Singular/plural correct ("1 open").

Done when: tsc + build pass; the three behaviors work in the browser at 375px and 1280px widths (state in your reply which of these you could not check).
```

## Prompt 3: Auth polish and error clarity

```
Task: make sign-up and log-in errors clear and correct. Files: components/signup-form.tsx, components/login-form.tsx, app/auth/callback/route.ts (currently an empty `export {}`), proxy.ts.

1. Empty fields: add `noValidate` to both forms and do explicit validation with clear inline messages ("Email is required", "Password is required", "First name is required", etc.), one error line per form plus aria-invalid on the offending input and `role="alert"` on the error text.
2. Login error mapping: Supabase message "Invalid login credentials" -> "Incorrect email or password." Any other error -> "Could not log in. Please try again."
3. Signup error mapping: if error message/code indicates the user already exists, show "An account with this email already exists. Log in instead." ALSO treat a successful response where `data.user?.identities?.length === 0` as the same duplicate-account error. Weak password -> show the Supabase reason in plain words. Network failure -> "Network error. Try again."
4. Signup success: with email confirmation OFF a session is returned; redirect to /dashboard. Keep a fallback message only if no session comes back.
5. Implement app/auth/callback/route.ts as a standard GET handler: read `code`, call `supabase.auth.exchangeCodeForSession(code)` with the server client from lib/supabase-server.ts, redirect to /dashboard on success or /login?error=callback on failure.
6. Logout: confirm it signs out and lands on /login; after logout, browser Back must not show list data (the proxy handles this; verify, do not rebuild).
7. Keep the name validation (letters only) but do not block typing characters silently; show the error message instead.

Done when: tsc + build pass; reply lists each error string you implemented.
```

## Prompt 4: Dark mode (complete, no flash, persists)

```
Task: implement real dark mode. Files: app/globals.css, app/layout.tsx, tailwind.config.ts, components/app-header.tsx, components/navbar.tsx, plus every file matched by the grep below.

Known problem: globals.css only sets --background/--foreground under prefers-color-scheme, while components hardcode light classes (bg-white, text-zinc-*, border-zinc-*, bg-zinc-*), and the element selectors for h1-h4/p/button/a sit OUTSIDE any @layer, so they override Tailwind utilities. Fix both.

1. In globals.css: move the h1-h4, p, button, a[href] element rules into `@layer base` and make their colors theme-aware (do not hardcode #3f3f46 / #71717a).
2. Tailwind 4 class strategy: add `@custom-variant dark (&:where(.dark, .dark *));`. Remove any `darkMode` setting in tailwind.config.ts that conflicts.
3. Define semantic CSS variables for light and dark (surface, surface-muted, border, text, text-muted; keep coral and turquoise brand colors) under :root and .dark, expose them through `@theme inline`, and replace hardcoded light classes everywhere with semantic classes (e.g. bg-surface, text-muted, border-line). Keep the existing look in light mode pixel-similar.
4. Dark palette: near-black surfaces (#0a0a0a / #171717 / #262626), text #ededed, muted #a3a3a3, borders #2e2e2e. Inputs, dialogs, the details sidebar, overdue tags, completed (line-through) items, placeholders, focus rings and the swipe/delete affordances must all be legible in both themes.
5. `components/theme-toggle.tsx`: button with aria-label ("Switch to dark/light mode") that cycles light and dark, persists the choice in localStorage key `theme`, defaults to the system preference when nothing is stored. Add it to app-header.tsx and navbar.tsx (landing/auth pages).
6. No flash of wrong theme: in app/layout.tsx add a tiny inline script in <head> that sets the `dark` class on <html> before paint (wrap storage access in try/catch), and `suppressHydrationWarning` on <html>. Add `color-scheme: light dark` handling so native inputs and scrollbars match.
7. Contrast: white text on the coral (#FF7F50) buttons is about 2.5:1 and fails WCAG AA. Fix in both themes by using dark text (e.g. #171717) on coral or a darker coral for filled buttons. Check turquoise text usage similarly.

Done when: `grep -rnE "bg-white|text-zinc-|border-zinc-|bg-zinc-|hover:bg-zinc" app components` returns nothing (or only intentional exceptions you list); tsc + build pass; toggle persists across refresh without a flash.
```

## Prompt 5: Responsive, first-time usability, keyboard and screen reader

```
Task: polish for the brief's "usable on phone and desktop", "first-time user needs no instructions", and accessibility. Files: components/dashboard-shell.tsx, sidebar.tsx, todo-view.tsx, todo-list-item.tsx, todo-details-sidebar.tsx, swipeable-item.tsx, add-todo-form.tsx, app/dashboard/page.tsx, app/layout.tsx.

1. Viewport: confirm `<meta name="viewport">` / Next viewport export exists. Test mentally and with CSS inspection at 360px: no horizontal scroll, sidebar drawer usable, details sidebar becomes full-width on small screens, tap targets >= 44px, text inputs >= 16px to prevent iOS zoom.
2. First-run flow: a new user with zero lists sees one clear empty state with a primary "Create your first list" button (opens the new-list input focused). After creating a list, the add-task input is auto-focused. A list with no tasks shows "No tasks yet. Add one above."
3. Swipeable items: verify there is also a visible, keyboard-reachable delete button for each todo (swipe must not be the only way). Add it if missing, with aria-label `Delete <title>`.
4. Done state: completed items must remain visibly different in both themes (strike-through plus muted color); also sort or visually separate done items below open ones only if it does not break order stability.
5. Accessibility: every icon-only button has an aria-label; checkboxes/toggles have accessible names; dialogs trap Escape; visible focus ring on all interactive elements (focus-visible); error text uses role="alert"; page has one <h1>; html has lang="en".
6. Loading and failure states: disable buttons while requests run; show an inline error (not alert()) if a request fails; never leave the UI in an optimistic state that contradicts the server (revert on failure).

Done when: tsc + build pass; reply lists anything you could not verify without a browser.
```

## Prompt 6: Tests (the important one is cross-user isolation)

```
Task: update Playwright tests and CI. Files: e2e/*.spec.ts, e2e/helpers.ts, playwright.config.ts, .github/workflows/ci.yml.

1. playwright.config.ts: baseURL = process.env.BASE_URL ?? 'http://localhost:3000'. When BASE_URL is not set, keep the existing webServer config; when set, skip starting a server.
2. Helpers: add `signUpRandomUser(page)` creating a unique user via the UI (email confirmation is OFF), returning credentials.
3. NEW e2e/isolation.spec.ts using two separate browser contexts (user A, user B):
   - A creates a list and a todo, notes their ids (via API responses).
   - B, authenticated, requests GET /api/todos?list_id=<A list>, expects 404.
   - B PATCHes and DELETEs A's todo id, expects 404 each; then A still sees the todo unchanged.
   - B DELETEs A's list id, expects 404; A still has the list.
   - B visits /dashboard/<A list id>, must not see A's data (404 page or redirect).
   - A signed-out context: GET /api/lists and /api/todos?list_id=x expect 401; visiting /dashboard redirects to /login.
4. NEW tests: rename list; delete list shows confirm dialog and Cancel keeps it; open count updates after add, complete, un-complete and delete; duplicate signup shows the duplicate error; wrong password shows "Incorrect email or password."; empty-field errors; dark mode toggle persists after reload.
5. Remove or fix any test that was already failing for the wrong reason (signup test previously failed; check if it assumed email confirmation). Do not weaken assertions to make tests pass.
6. CI: keep existing workflow; ensure it does not require TEST_EMAIL for the new random-user tests; document required secrets in a comment.

Run: npx playwright test --project=chromium (locally, once). Report pass/fail counts only plus the first failing assertion if any.
```

## Prompt 7: README, health route, known issues

```
Task: documentation and small ops items. Files: README.md, app/api/health/route.ts (new), .env.example.

1. NEW app/api/health/route.ts: GET returns { ok: true } and performs one trivial anon query (e.g. `from('profiles').select('id').limit(1)`) so the Supabase project registers activity (free projects can pause after inactivity). Return only { ok: true } regardless of query result; never expose data or errors.
2. Rewrite README.md (keep it accurate and short). Required sections:
   - What was built (feature list matching the brief; mention deadlines/overdue, dark mode, tests).
   - Stack and hosting (Next.js 16, Supabase Auth + Postgres with RLS, Tailwind 4, Vercel).
   - Run locally: prerequisites, create a Supabase project, run supabase/schema.sql, disable "Confirm email", set .env.local from .env.example, npm install, npm run dev.
   - Security notes: passwords handled by Supabase Auth (hashed), RLS on all tables, no service-role key used, secrets via env vars.
   - Tests: how to run, what the isolation test covers, CI.
   - Deployment: Vercel env vars; Supabase Auth Site URL and Redirect URLs must include the production URL.
   - Test account: placeholders `TEST_ACCOUNT_EMAIL` / `TEST_ACCOUNT_PASSWORD` for the human to fill.
   - Known issues / limitations: write only issues you actually found; include "free Supabase projects pause after inactivity" and "email confirmation and password reset not implemented".
3. Keep the MIT LICENSE.txt unchanged.

Done when: a stranger following only the README could run the app; tsc + build pass.
```

## Prompt S1 (stretch, only after 1 to 7 pass): filter and clear completed

```
Task: in components/todo-view.tsx add an All / Open / Done segmented filter (client-side, default All, aria-pressed on buttons) and a "Clear completed" button that is shown only when completed items exist and goes through components/confirm-dialog.tsx. Clear completed deletes via a new DELETE /api/todos?list_id=<id>&completed=true (same auth and ownership pattern as other routes, 404 if the list is not the caller's, returns 204), and must update open count and UI. Add one Playwright test. Done when tsc + build + that test pass.
```

---

## Human steps B: deploy and submit (no AI needed)

1. Push to GitHub. Import into Vercel. Add the two env vars (Production and Preview). Deploy.
2. Supabase -> Authentication -> URL Configuration: Site URL = your Vercel URL; Redirect URLs include `https://<your-app>.vercel.app/**` and `http://localhost:3000/**`.
3. Run `BASE_URL=https://<your-app>.vercel.app npx playwright test` once against the live site.
4. Create the judge account in the live UI. Make 2 lists, with a mix of done and open items in each, and one overdue item.
5. Fill the test credentials into the README and the submission form.
6. If the repo is private, share it with the judges.
7. Before submitting (and again just before judging), open the live site and log in so the Supabase project is active.
8. Optional: record a demo of 3 minutes or less.

## Final QA against the brief (10 minutes, two different browsers)

- Sign up with empty fields, a duplicate email, and a wrong password: each gives a clear message.
- Refresh after login: still signed in. Logout, press Back: no data visible.
- Signed out, open `/dashboard` and a `/dashboard/<list id>`: redirected to login.
- Create, rename, delete (with confirm) a list; open count is right after add, tick, untick, delete.
- Log in on a second browser or phone: same lists and items.
- Account B pasting account A's list URL: no data.
- 375px width: no horizontal scroll, everything tappable. Toggle dark mode, refresh: persists.
- Search the git history and repo for keys: `git log -p | grep -i -E "service_role|eyJ"` returns nothing.
