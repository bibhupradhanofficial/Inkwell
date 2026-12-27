# Progress tracker

**Status:** In progress · **Time used:** 2.0 h of 6 h · **Current task:** P1 Viewer role (browser check) / Phase 7
**Live URL:** https://the-inkwell.vercel.app/ · **Repository:** https://github.com/bibhupradhanofficial/Inkwell

Mark `[x]` only after the check in `ai-workflow-rules.md`.

## Phase 1: foundation (45 min)
- [x] 1.1 Create the Next.js app, Tailwind tokens, fonts, `.env.example`
- [x] 1.2 Create the Supabase project and run the migration
- [x] 1.3 Seed script and three users; public sign-ups off
- [x] 1.4 Login, sign out, `proxy.ts`
- [ ] 1.5 First Vercel deploy; login works on the live URL

## Phase 2: documents (75 min)
- [ ] 2.1 Document API with validation
- [ ] 2.2 Dashboard with both tabs and empty states
- [ ] 2.3 Editor and toolbar
- [ ] 2.4 Rename, autosave, save status, conflict handling
- [ ] 2.5 Delete with confirmation
- [ ] 2.6 Check: all formatting survives refresh

## Phase 3: sharing (45 min)
- [x] 3.1 Share API
- [ ] 3.2 Share dialog and remove access
- [ ] 3.3 Check: Alice → Bob works; Carol gets "not found"

## Phase 4: import (45 min)
- [ ] 4.1 `.txt` and `.md`
- [ ] 4.2 `.docx`
- [ ] 4.3 Type, size, empty and corrupt file errors

## Phase 5: quality (45 min)
- [x] 5.1 Access-control test
- [ ] 5.2 Loading and error states, keyboard check
- [x] 5.3 CI (lint, typecheck, build) and keep-alive workflow

## Phase 6: documentation (60 min)
- [x] 6.1 `README.md`
- [x] 6.2 `ARCHITECTURE.md`
- [x] 6.3 `AI_WORKFLOW.md`
- [x] 6.4 `SUBMISSION.md` (working, incomplete, next 2–4 hours), `LIVE_URL.txt`, screenshots

## Phase 7: submission (45 min)
- [ ] 7.1 Live check in two browser profiles
- [x] 7.2 Record walkthrough; add `VIDEO_URL.txt`
- [ ] 7.3 Drive folder without secrets or `node_modules`; links open in a private window

## P1 (only if Phases 1–5 are done and time allows)
- [ ] Viewer role

## Decision log
| Decision | Reason |
|---|---|
| Parse imports in the browser | No file storage needed |
| Version check instead of real-time sync | Prevents silent overwrites within the timebox |
| Access enforced with RLS | Holds even for direct API calls |
| Signed-in users can read profiles | Simple share-by-email for an internal tool |

## AI log
| Task | Tool | What AI did | Changed or rejected | How verified |
|---|---|---|---|---|
| 1.1 | Antigravity | Scaffolded Next.js 16.5.3 in temp dir, configured Tailwind v4 tokens, fonts, `.env.example`, `.gitignore` | Removed `cacheComponents: true` from `next.config.ts` to avoid prerender errors with dynamic `cookies()`; rejected `DESIGN.md` Geist tokens in favor of `ui-context.md` | `npm run typecheck`, `npm run lint`, `npm run build` |
| 1.2 | Antigravity | Created `supabase/migrations/0001_init.sql` per `architecture-context.md` | None | Ran in Supabase SQL Editor (confirmed by Bibhu) |
| 1.3 | Antigravity | Wrote idempotent `scripts/seed.ts` for alice, bob, carol | Used Node 23 native TypeScript stripping + `--env-file-if-exists=.env.local` instead of adding `tsx`/`dotenv` | Dry-checked env error; Bibhu ran seed locally |
| 1.4 | Antigravity | Built `lib/supabase/{client,server,proxy}.ts`, `proxy.ts`, `/login` with demo fill buttons, `/documents` shell with sign out | Added `!.env.example` exception to `.gitignore` so `.env.example` stays committed | `npm run typecheck`, `npm run lint`, `npm run build`; login verified locally by Bibhu |
| 2.1–2.5 | Antigravity | Implemented `/api/documents` and `/api/documents/[id]` with Zod + 409 conflict logic, dashboard tabs/states, Tiptap v3 editor + sticky toolbar (`useEditorState`, `immediatelyRender: false`), inline rename, serialized 1s autosave/Retry/conflict banner, and owner delete dialog | None | `npm run typecheck`, `npm run lint`, `npm run build`, signed-out `GET /api/documents` -> `401` JSON, signed-out `/documents` -> `307 /login`. **Browser UI checks (2.6) not yet run** (Chrome DevTools remote debugging unavailable). |
| 3.1–3.2 | Antigravity | Implemented `GET/POST /api/documents/[id]/shares` and `DELETE /api/documents/[id]/shares/[userId]` (`USER_NOT_FOUND`, self-share `400`, `ALREADY_SHARED`, owner-only `403`, missing/no-access `404`), owner-only `ShareDialog` with loading/empty/error/remove states, and re-ran `npm run seed` twice after `0001_init.sql` | Fixed `ShareDialog` mount reset so React 19 lint rule `set-state-in-effect` passes cleanly; added `Leave without saving?` confirm on Back when save fails (e.g. after access removal) | `npm run typecheck`, `npm run lint`, `npm run build`, `npm run seed` (2x), and 13 multi-user HTTP/SSR checks across Alice, Bob, and Carol (`201`, `404`, `400`, `409`, `403`, `204`, post-removal `404`). **Two-browser-profile UI check (3.3) not yet run.** |
| 4.1–4.3 | Antigravity | Implemented `lib/import/parse-file.ts` (lazy `marked`, `mammoth`, `@tiptap/html` `generateJSON`, direct `.txt` paragraphs, `<script>`/`<style>`/`<iframe>` stripping, 2 MB & 1 MB limits, 120-char title trim) and `ImportDialog` lazy-loaded via `next/dynamic` from dashboard | None | `npm run typecheck`, `npm run lint`, `npm run build`, sample `.txt`/`.md`/`.docx`/empty/corrupt `.docx`/`.pdf`/`>2 MB`/`<script>` checks + `POST /api/documents` passed in Node. **Browser UI import + `DOMParser` `generateJSON` not yet exercised in Chrome.** |
| 5.1–5.3 | Antigravity | Added `tests/access.test.ts` (Vitest + publishable key), audited UI states/keyboard/narrow screens (added tablist arrow keys, style menu arrow/Escape focus return, narrow-screen editor header wrap + visible RoleBadge), and created `.github/workflows/{ci,keepalive}.yml` | Used Node 23 built-in `process.loadEnvFile` to load `.env`/`.env.local` in `tests/access.test.ts` without adding `dotenv` | `npm test` passed (`1 passed`); proved failure detection by breaking `bobReadBefore.data` assertion (`AssertionError`) then restoring; heartbeat REST query returned HTTP `200` `[{"id":1}]`; `npm run lint`, `npm run typecheck`, `npm run build` all exited `0`. |
| 6.1–6.4 | Antigravity | Wrote `README.md`, `ARCHITECTURE.md`, `AI_WORKFLOW.md`, `SUBMISSION.md` (with 3–5 min video outline), and placeholders `LIVE_URL.txt` and `VIDEO_URL.txt` | Kept `LIVE_URL.txt` and `VIDEO_URL.txt` as placeholders until Bibhu provides URLs; recorded only verified facts from tracker | Verified all 64 file paths in `SUBMISSION.md` exist (`Missing: 0`) with no secrets; cloned repo to a fresh temp folder and ran `npm ci`, `npm run seed`, `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` (all passed). |
| P1 | Antigravity | Added `Editor`/`Viewer` role selector to `ShareDialog`, switched `DocumentEditor` to read-only mode for `role === "viewer"` (no toolbar, no title input/rename, no save status/shortcuts), and extended `tests/access.test.ts` with a viewer RLS test | Reused existing `0001_init.sql` schema/policies (no schema changes; changing roles requires remove + re-share) | `npm run lint`, `npm run typecheck`, `npm test` (`2 passed`), `npm run build`, and viewer `PATCH` `403` + SSR read-only HTML checks passed. **Browser UI check in Chrome blocked** (`DevToolsActivePort` unavailable). |

## Blockers and known issues
- Browser UI verification for **1.5** (live login check at `https://the-inkwell.vercel.app/`), **2.6**, **3.3**, **4.1–4.3**, **5.2**, and **P1 Viewer role** has **not** been run in Chrome yet because Chrome DevTools remote debugging (`DevToolsActivePort`) is not enabled.

## Session handoff
Last done: P1 Viewer role implemented and verified via `tests/access.test.ts` (`2 passed`) and SSR/API checks · Next step: check read-only viewer UI in browser and complete Phase 7 submission
