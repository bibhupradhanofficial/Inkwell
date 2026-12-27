# Submission: Inkwell

## Deliverable file list

All tracked source and documentation files (excluding `.env`, `.env.local`, `node_modules`, `.next`, `.git`, `tsconfig.tsbuildinfo`, and `.agents`):

- `README.md`, `ARCHITECTURE.md`, `AI_WORKFLOW.md`, `SUBMISSION.md`, `LIVE_URL.txt`, `VIDEO_URL.txt`
- `prd.md`, `brand-guidelines.md`, `DESIGN.md`, `AGENTS.md`, `skills-lock.json`
- `context/ai-workflow-rules.md`, `context/architecture-context.md`, `context/code-standards.md`, `context/progress-tracker.md`, `context/project-overview.md`, `context/ui-context.md`
- `.env.example`, `.gitignore`, `package.json`, `package-lock.json`, `tsconfig.json`, `next.config.ts`, `next-env.d.ts`, `eslint.config.mjs`, `vitest.config.ts`, `proxy.ts`
- `.github/workflows/ci.yml`, `.github/workflows/keepalive.yml`
- `supabase/migrations/0001_init.sql`, `scripts/seed.ts`, `tests/access.test.ts`
- `app/globals.css`, `app/layout.tsx`, `app/icon.svg`, `app/page.tsx`, `app/login/page.tsx`
- `app/(app)/documents/page.tsx`, `app/(app)/documents/[id]/page.tsx`
- `app/api/documents/route.ts`, `app/api/documents/[id]/route.ts`
- `app/api/documents/[id]/shares/route.ts`, `app/api/documents/[id]/shares/[userId]/route.ts`
- `components/auth/login-form.tsx`
- `components/documents/documents-dashboard.tsx`, `components/documents/import-dialog.tsx`
- `components/editor/document-editor.tsx`, `components/editor/editor-toolbar.tsx`
- `components/sharing/share-dialog.tsx`
- `components/ui/app-header.tsx`, `components/ui/brand-wordmark.tsx`, `components/ui/confirm-delete-dialog.tsx`, `components/ui/role-badge.tsx`, `components/ui/sign-out-button.tsx`
- `lib/api-errors.ts`, `lib/auth.ts`, `lib/types.ts`, `lib/validation.ts`
- `lib/editor/extensions.ts`, `lib/import/parse-file.ts`
- `lib/supabase/client.ts`, `lib/supabase/server.ts`, `lib/supabase/proxy.ts`
- `public/file.svg`, `public/globe.svg`, `public/next.svg`, `public/vercel.svg`, `public/window.svg`

## What works

- **Auth & session protection:** Email/password sign-in, three seeded accounts (`alice@inkwell.test`, `bob@inkwell.test`, `carol@inkwell.test`), demo-fill buttons, sign out, `proxy.ts` page redirects, and JSON `401` responses on API routes (verified locally).
- **Documents & conflict-safe API:** List owned/shared documents, create, read, version-checked `PATCH` (`409 VERSION_CONFLICT` on stale saves), and owner-only `DELETE` (`403` for collaborators, `404` for unauthorized users).
- **Access control (RLS):** Verified by `tests/access.test.ts` (publishable key only) and multi-user HTTP checks across Alice, Bob, and Carol.
- **Sharing API & UI:** Share by email (`USER_NOT_FOUND`, self-share `400`, `ALREADY_SHARED`) with `Editor` or `Viewer` role choice, list shares, remove access, owner-only `ShareDialog`, and read-only viewer editor (no toolbar, rename, or save).
- **Import & Editor code:** Built and passing `lint`, `typecheck`, and `build`; `.txt`/`.md`/`.docx` parsing, sanitization, and limits verified in Node.
- **CI & keep-alive:** GitHub Actions workflows for `lint`/`typecheck`/`build` and daily `heartbeat` query (verified `200`).

## What is incomplete or unverified

- **Browser UI walkthroughs:** Interactive Chrome checks for formatting persistence across refresh (`2.6`), 30-second typing, two-tab conflict UI, offline Retry UI, two-profile sharing UI (`3.3`), browser-DOM `generateJSON` via `ImportDialog` (`4.x`), live keyboard audit (`5.2`), and read-only viewer UI (`P1`) remain to be run in Chrome.
- **Phase 7 deliverables:** Final `LIVE_URL.txt`, `VIDEO_URL.txt` walkthrough recording, and clean Google Drive export folder.

## Next 2–4 hours

1. Run the two-browser-profile checklist on the live Vercel URL and record the 3–5 minute walkthrough video.
2. Add Playwright E2E tests covering editor formatting, 2-tab conflicts, viewer mode, and browser file import.
3. Add inline role switching (`PATCH /api/documents/[id]/shares/[userId]`) in `ShareDialog` instead of remove + re-add.
4. Add unit tests for `lib/import/parse-file.ts` and `lib/validation.ts`, and add document search/sorting on `/documents`.

## Walkthrough video outline (3–5 minutes)

- **0:00–0:40 — Problem & sign-in:** Show `/documents` redirecting to `/login`, highlight no public sign-up, click Alice's demo-fill button, and sign in.
- **0:40–1:45 — Create, format & persist:** Create a new document, rename it inline, apply H1/H2/H3, bold, italic, underline, bulleted and numbered lists, undo/redo, verify `Saved`, and refresh to prove persistence.
- **1:45–2:35 — Import & limits:** Open **Import file**, point out `.txt, .md or .docx, up to 2 MB`, import a `.md` or `.docx` file, and show an error on an unsupported `.pdf` or empty file.
- **2:35–3:45 — Two-user sharing & RLS:** Share with `bob@inkwell.test`. Switch to Bob's browser profile, open **Shared with me** (note Alice's name, Editor badge, and hidden Share/Delete buttons), edit, and show Alice reloading to see the change. Open the URL as Carol to show `"Document not found"`.
- **3:45–4:30 — Conflict, revocation & test:** Trigger a two-tab edit conflict (preserving text + Reload prompt) or remove Bob while editing, then show `npm test` (`tests/access.test.ts`) passing in the terminal.
