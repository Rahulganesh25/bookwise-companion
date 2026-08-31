# Fix Google sign-in, book saving, progress tracking, and plan limits

## What I found (verified against your project)

**1. Google sign-in — the app code is fine, the provider is not enabled.**
`src/routes/auth.tsx` calls the Lovable broker (`lovable.auth.signInWithOAuth("google")`), which is the correct method for this stack, and the broker sets the Supabase session for you. The database shows `auth.users = 2` but **zero Google identities have ever been created**, which means the flow never reaches a successful Google login. Since this project uses your own (bring-your-own) Supabase project, the Google provider and its client ID/secret must be configured in your Supabase dashboard — no code change can substitute for that. Details and the exact values are in "What you must configure" below.

Two real code bugs exist alongside it:

- Every failure is collapsed into "Google sign-in didn't complete" — the actual Supabase/Google error is discarded, which is why you cannot see the cause.
- After Google returns, the intended destination is written to `sessionStorage` under `bc_next` but **nothing ever reads it**, so a successful Google login lands on the landing page instead of onboarding/dashboard.

**2. Uploaded books are never saved — confirmed root cause.**
`src/lib/book-store.tsx` parses, chunks and embeds a book entirely in memory and **never calls `saveProcessedBook**`, even though that server function already exists and works. Same for study activity: `recordEvent` and `saveAssessment` are never called from the study flow. The database confirms it: `books = 0`, `topics = 0`, `study_events = 0`, `assessments = 0`. That is why the library is empty, the dashboard is empty, and progress shows nothing.

**3. Plan limits are enforced in one place only.**
`saveProcessedBook` checks the monthly book limit, but because it's never called, the limit is never applied, and nothing in the UI shows the user their plan or remaining uploads.

## What I'll change (code)

**Google sign-in (`src/routes/auth.tsx` only — email/password untouched)**

- Surface the real error text from the broker/Supabase instead of the generic message, with friendly wording for the common cases ("provider is not enabled", "redirect URL not allowed", popup blocked/closed).
- Read `bc_next` after the session appears and navigate to the saved destination (falling back to `/onboarding` for brand-new users, `/dashboard` for returning users) — new and returning users both land correctly.
- No new Supabase client, no new auth provider, no change to `AuthProvider` session handling (it already persists the session correctly via `getSession` + `onAuthStateChange`).

**Book persistence (`src/lib/book-store.tsx`, `src/components/UploadCard.tsx`)**

- After parsing/embedding succeeds, call the existing `saveProcessedBook`; show a clear message and keep the book unsaved if the server rejects it (e.g. plan limit reached).
- Record a `book_uploaded` study event and update `books.last_studied_at` when a topic is studied.
- Persist assessments through the existing `saveAssessment` / `gradeAssessment` functions so results, topic mastery and progress charts populate.
- Add an "Open a saved book" path on `/study` (via the existing `loadBook`) so a book from the library reopens instead of forcing a re-upload; library "Study" links carry the book id.

**Plan limits enforced everywhere**

- Add a `getPlanUsage` server function returning plan, monthly limit and books used this month.
- Upload card: show "X of Y books used this month" before upload, and block with an upgrade link when the limit is reached, instead of failing after a long parse.
- App shell/dashboard: show current plan + usage with an upgrade link to `/plan`.
- Keep the authoritative check inside `saveProcessedBook` (server-side) — the UI additions are guidance, not the security boundary.

Existing UI/design, email/password auth, tables, RLS and user data all stay as they are.

## What you must configure (I cannot do this for you)

**A. Supabase dashboard → Authentication → Providers → Google: enable it.**
Enter the Client ID and Client Secret from Google Cloud. Do not paste them into the code or into chat.

**B. Google Cloud Console → APIs & Services → Credentials → OAuth client (Web application):**

- Authorized JavaScript origins:
  - `https://bookcognitio.lovable.app`
  - `https://id-preview--895f4db9-e951-44db-afae-b0fa7eb8e8a7.lovable.app`
- Authorized redirect URI:
  - `https://vuqfjcacovpqruubkywj.supabase.co/auth/v1/callback`

**C. Supabase dashboard → Authentication → URL Configuration:**

- Site URL: `https://bookcognitio.lovable.app`
- Redirect URLs (add all): `https://bookcognitio.lovable.app/**`, `https://id-preview--895f4db9-e951-44db-afae-b0fa7eb8e8a7.lovable.app/**`

Localhost is not needed and will not interfere; the origin is passed per request, so preview and production each work once both are listed above.

## How to test after the fix

1. Open the published app in a fresh/incognito window, click "Continue with Google" and sign in with an account that has never used the app — you should land on onboarding, then the dashboard, and stay signed in after a refresh.
2. Sign out and sign in with the same Google account again — it should go straight to the dashboard.
3. If it still fails, the error box will now name the real reason (that message tells us whether it's provider config or redirect URLs).
4. Upload a book on `/study`: it should appear in `/library` immediately, count against your monthly quota in the upload card, and show up on the dashboard.
5. Study a topic and take an assessment — `/progress` should then show mastery and activity.
6. On a Free account, upload until the 2-book limit is hit: the upload card should block with an upgrade link before parsing starts.  
