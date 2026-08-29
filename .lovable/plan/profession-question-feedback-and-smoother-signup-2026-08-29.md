# Profession question, feedback, and smoother signup

## 1. Add a profession question to the questionnaire

Add a fifth step to `/start`: "What best describes your current profession?" with options
Student, Software / Engineering, Sales or Marketing, Founder or Manager, Researcher or Academic,
Healthcare, Finance or Law, Other.

The answer is carried through sign-up and pre-selects the profession on the `/onboarding` screen,
so the user never answers the same thing twice. The onboarding screen keeps only the name field
when a profession was already chosen (with an "change" link to pick another).

## 2. Feedback section on the dashboard

- A "Share feedback" card on the dashboard: a rating (1-5) plus a free-text message, with a
  thank-you state after sending.
- Feedback is stored in a new `feedback` table (rating, message, page, and the user it came from).
- Users can submit and see only their own feedback; you as the owner can read everything from the
  Supabase dashboard (a simple SQL view/table listing all feedback with the submitter's name).

## 3. Fix the account-creation / email confirmation flow

Today sign-up sends a confirmation email whose link points back at a Lovable URL instead of your
app, so clicking it looks broken.

Fix in two parts:
- Turn on auto-confirm for email sign-ups, so creating an account signs the user straight in and
  no confirmation email is needed. This removes the broken link entirely and makes the flow one
  step: enter details -> land on onboarding.
- Keep password reset working: the reset email still uses an explicit redirect to
  `/reset-password` on the app's own origin, and the app's Site URL / redirect allow-list is set
  to the app domain so any auth email lands on BookCognitio, not Lovable.

The sign-up screen is updated accordingly: no more "check your email" state, it navigates to the
onboarding step as soon as the account exists, with clear inline errors (e.g. email already in use,
weak password).

## Technical notes

- `src/routes/start.tsx`: add the `profession` question to `QUESTIONS`; keep storing answers in
  `sessionStorage` under `bc_onboarding`.
- `src/routes/_authenticated/onboarding.tsx`: read `answers.profession` and prefill/skip.
- Migration: `public.feedback` (id, user_id -> auth.users, rating int, message text, page text,
  created_at, updated_at) with GRANTs, RLS (`auth.uid() = user_id` for insert/select) and the
  updated_at trigger.
- New server functions in `src/lib/library.functions.ts`: `submitFeedback`, `listMyFeedback`
  (authenticated middleware).
- Dashboard feedback card as a small component using React Query mutation.
- Auth config: enable `auto_confirm_email`; set site URL / additional redirect URLs to the
  project's preview and published domains.
