# Inkwell

**Write it. Share it. Done.**

Inkwell is a lightweight collaborative document editor built with Next.js (App Router), TypeScript, Tailwind CSS v4, Tiptap v3, and Supabase (Postgres, Auth, Row Level Security).

## Links

- Production URL: https://the-inkwell.vercel.app/ (also recorded in [`LIVE_URL.txt`](./LIVE_URL.txt))
- GitHub Repository: https://github.com/bibhupradhanofficial/Inkwell
- Walkthrough Video: https://youtu.be/5StWFl5BzWg (also recorded in [`VIDEO_URL.txt`](./VIDEO_URL.txt))

## Demo accounts

Public sign-ups are disabled. Use one of the three seeded accounts on `/login` (one-click fill buttons are provided on the login form):

| User | Email | Role in demo |
|---|---|---|
| Alice | `alice@inkwell.test` | Document owner |
| Bob | `bob@inkwell.test` | Collaborator (editor) |
| Carol | `carol@inkwell.test` | Unauthorized third user |

All three accounts use the password configured in `NEXT_PUBLIC_DEMO_PASSWORD`.

## Prerequisites

- Node.js `>= 22.13` (tested on `v23.11.0`) and npm
- A free [Supabase](https://supabase.com) project
- (Optional) [Vercel](https://vercel.com) Hobby account for deployment

## Setup

1. Clone the repository and install dependencies:

   ```bash
   npm ci
   ```

2. Copy `.env.example` to `.env.local` (or `.env`) and fill in your values:

   ```bash
   cp .env.example .env.local
   ```

   | Variable | Required where | Purpose |
   |---|---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | App, CI, keep-alive, seed, tests | Supabase project URL |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | App, CI, keep-alive, seed, tests | Supabase publishable (`anon`) key |
   | `NEXT_PUBLIC_DEMO_PASSWORD` | App (demo fill), seed, tests | Password assigned to the 3 demo accounts |
   | `SUPABASE_SECRET_KEY` | Local `npm run seed` only | Service role key used only to create/confirm demo users. Never put in Vercel, GitHub Secrets, or client code. |

3. Run the database migration:
   - Open your Supabase **SQL Editor**, paste [`supabase/migrations/0001_init.sql`](./supabase/migrations/0001_init.sql), and run it.

4. Disable public sign-ups:
   - In Supabase **Authentication → Sign In / Providers** (User Signups), turn off **Allow new users to sign up** and save.

5. Seed the demo users (idempotent; safe to run multiple times):

   ```bash
   npm run seed
   ```

## Run locally

Development server:

```bash
npm run dev
```

Production build and server:

```bash
npm run build
npm run start
```

Open `http://localhost:3000`. Signed-out visits redirect to `/login`.

## Test and verify

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

`npm test` runs [`tests/access.test.ts`](./tests/access.test.ts) using the Supabase publishable key and real sessions for Alice, Bob, and Carol, verifying Postgres RLS enforcement and cleaning up its test document afterward.

## Supported import file types

- `.txt` (plain text converted directly into paragraphs)
- `.md` (parsed in the browser with `marked`, `<script>`/`<style>`/`<iframe>` tags stripped, converted with `@tiptap/html` `generateJSON`)
- `.docx` (parsed in the browser with `mammoth`, converted with `@tiptap/html` `generateJSON`)
- **Size limits:** `2 MB` maximum import file size; `1 MB` maximum serialized Tiptap JSON document size.
- Images, tables, and complex Word formatting are not imported.

## Known limits

- **No real-time co-editing or live cursors:** Concurrent edits use optimistic `version` locking (`409 VERSION_CONFLICT`), stopping autosave and preserving on-screen text so you can copy before reloading.
- **Out of scope:** Comments, version history, public share links, email invites, folders, search, images, tables, dark mode, offline sync, and mobile editing polish.
- **P1 viewer role:** `ShareDialog` lets owners add collaborators as `Editor` or `Viewer`. Viewers see a read-only document with no toolbar, rename, or save controls; changing an existing collaborator's role requires removing and re-adding them.
- **Supabase Free inactivity:** Supabase may pause inactive Free projects after ~7 days; [`.github/workflows/keepalive.yml`](./.github/workflows/keepalive.yml) runs a daily `heartbeat` query using the publishable key to reduce pausing risk.
