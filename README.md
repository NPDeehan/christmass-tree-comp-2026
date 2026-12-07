# The Great Tree Showdown 2026

A static voting page (plain HTML/CSS/JS) for GitHub Pages. Votes are stored in Supabase, where the public key can only **add** votes and never read them.

## Preview locally

Open `index.html` in a browser, or run `npx serve .`. With `config.js` blank the page runs in **demo mode**: the whole flow works, but votes are only logged to the browser console.

## 1. Set up Supabase (about 10 minutes)

1. Create a free project at <https://supabase.com>.
2. Open **SQL Editor > New query**, paste the contents of [supabase/schema.sql](supabase/schema.sql) and press **Run**. This creates the `votes` table and locks it so the public key can only insert.
3. Open **Project Settings > API** and copy the **Project URL** and the **anon / publishable** key into [config.js](config.js).
   The anon key is meant to be public. It is safe because of the insert-only rules in step 2. **Never** put the `service_role` key in this repo.

## 2. Deploy to GitHub Pages

1. Push this folder to a GitHub repo.
2. **Settings > Pages > Build and deployment**: Source = *Deploy from a branch*, Branch = `main`, folder `/ (root)`.
3. Share the link GitHub gives you (`https://<user>.github.io/<repo>/`).

## Reading the results

**Local dashboard (recommended):** `admin/` holds a results page that runs only on your machine and is gitignored, so it is never published.

1. Copy `admin/.env.example` to `admin/.env` and paste in your Supabase **secret** key (Project Settings > API Keys > Secret keys).
2. Run `node admin/server.mjs` (Node 21 or later) and open <http://localhost:5050>.

It shows the live split, a votes-over-time chart and every ballot with its comment. You can count by first vote per email, latest vote per email, or every ballot.

You can also look in the Supabase dashboard: **Table Editor > votes**, or the SQL Editor. Queries for a de-duplicated tally (first vote per email) and for repeat voters are at the bottom of `supabase/schema.sql`.

## Notes

- Every submission is stored, with the email lowercased. Duplicates are handled when you tally, not blocked, so the page never reveals which emails have voted.
- Light bot protection: honeypot field, length limits enforced by the database, and a `localStorage` flag that shows the thank-you screen on repeat visits from the same browser. This is not bulletproof, and for a friendly poll it doesn't need to be.
- Tree captions live in [index.html](index.html) and are easy to edit.
