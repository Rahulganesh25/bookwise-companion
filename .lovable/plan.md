# Make saved books openable from the Study page on any device

## What's actually happening

Your book is safely stored in your account, not on the device. I checked the database: "Introduction to Business" is saved with 137 topics and 700 indexed passages, all with embeddings. So nothing is lost, and a new device can read it.

The problem is navigation, not storage. The Study page only opens a saved book when you arrive with a book selected from the Library ("Study" button on a book card). If you open Study directly — which is what "Start studying" on the dashboard and the top nav do — it always shows the upload box, so on a fresh device it looks like you have to upload again.

## What I'll change

- On the Study page, when no book is open, show a "Your saved books" list above the upload box: title, file type, topic count, last studied. Clicking one opens it instantly from your account, with no re-upload and no re-processing.
- When you land on Study with nothing selected and you have books, auto-open the most recently studied one, with an "Upload another book" action to get back to the upload box.
- While a saved book is open, add a "Switch book" control so you can jump between saved books without going back to the Library.
- Make the dashboard's primary action open your last-studied book when you have one, instead of always going to the empty upload state.

No changes to upload, parsing, embeddings, plan limits, auth, or the visual design — only the entry points into an already-saved book.

## Technical notes

- Reuse the existing `listBooks` server function for the picker and the existing `openSavedBook` / `loadBook` path to hydrate topics and chunks; no new tables, migrations or server functions.
- Work is confined to `src/routes/_authenticated/study.tsx`, `src/components/UploadCard.tsx` (or a small sibling `SavedBooksCard`), and the dashboard's primary link.
- Auto-open only runs when the `book` search param is absent and the book list is non-empty, guarded so it doesn't re-trigger on re-render.

## How to test

1. On the second device, sign in and open Study — your saved book should load with its topics, no upload prompt.
2. Click "Upload another book" — the upload box returns, quota text unchanged.
3. Use "Switch book" (once you have two books) to move between them without re-processing.
