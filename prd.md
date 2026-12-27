# PRD: Inkwell, a lightweight collaborative document editor

**Owner:** Bibhu Pradhan · **Status:** Ready to build · **Timebox:** 6 hours maximum
**Context:** Ajaia AI-Native Full Stack Developer assignment. "Inkwell" is a working name.
**Companion file:** `brand-guidelines.md`

## 1. Problem and goal

Teams need a simple place to write a document, bring in existing text, and give a colleague access. Ship one reliable path, deployed and testable:

**Sign in → create or import → format → save → share → colleague opens and edits.**

### Success criteria

- A reviewer completes that path on the live URL in under 3 minutes with no setup.
- Formatting survives save, refresh and reopen.
- A user without access cannot read or change a document, even by calling the API directly.
- The project costs ₹0 to build, host and review.

## 2. Users

| User | Need |
|---|---|
| Owner | Create, edit, rename, delete and share documents |
| Collaborator | Find documents shared with them and read or edit them |
| Reviewer | Test both roles quickly with ready-made accounts |

## 3. Scope

### P0: must ship

**Authentication**
- Email and password sign-in with Supabase Auth. No public sign-up.
- Three seeded accounts: `alice@inkwell.test`, `bob@inkwell.test`, `carol@inkwell.test`.
- Demo credentials shown on the login page with one-click fill. Use demo data only.

**Dashboard**
- Two tabs: **My documents** and **Shared with me**.
- Each row shows title, owner, last updated and a role badge.
- **New document** and **Import file** buttons.

**Editor**
- Bold, italic, underline.
- Paragraph, Heading 1, 2 and 3.
- Bulleted and numbered lists.
- Undo, redo and the standard keyboard shortcuts.
- Inline rename: 1–120 characters, empty becomes "Untitled document".
- Autosave 1 second after typing stops, plus Ctrl/Cmd+S.
- Save status: Saving, Saved, or Save failed with Retry.
- Warn before leaving with unsaved changes.

**File import**
- `.txt`, `.md` and `.docx` become a new document owned by the uploader.
- Maximum 2 MB. Supported types and limit shown in the UI and README.
- Title comes from the file name.
- Images, tables and complex Word styling are not preserved. Say so in the dialog.

**Sharing**
- The owner shares by email with an existing user.
- The owner can see who has access and remove them.
- Clear errors for unknown email, sharing with yourself, and duplicates.

**Persistence and permissions**
- Content stored as Tiptap JSON in Postgres.
- Row Level Security (RLS) enforces access.

### P1: one stretch, only after P0 is deployed

Viewer and editor roles. Viewers get a read-only editor with the toolbar hidden.

### Out of scope

Real-time co-editing and cursors, comments, version history, public links, email invites, folders, search, images, tables, offline mode and mobile editing polish. Narrow screens must still be readable.

## 4. Permissions

| Action | Owner | Editor | Viewer (P1) | No access |
|---|---|---|---|---|
| Read | Yes | Yes | Yes | No |
| Edit content and title | Yes | Yes | No | No |
| Share or remove access | Yes | No | No | No |
| Delete | Yes | No | No | No |

Without the P1 stretch, everyone shared on a document is an editor.

## 5. Free stack

| Need | Choice | Why |
|---|---|---|
| Framework | Next.js (App Router), TypeScript | One repo for UI and server code; you already use it |
| Styling | Tailwind CSS, Lucide icons | Free and fast |
| Editor | Tiptap with `StarterKit` | Open-source core; v3 StarterKit includes underline |
| Database and auth | Supabase Free | Postgres, auth and RLS together |
| Import | `mammoth` (.docx), `marked` (.md) | Free libraries, no conversion API |
| Validation | Zod | Shared request schemas |
| Tests | Vitest | Free |
| Hosting | Vercel Hobby | Free deployment from GitHub |
| CI and keep-alive | GitHub Actions | Free for public repositories |

Do not use paid Tiptap extensions or Tiptap Cloud.

### Free-tier limits to plan around

- **Supabase pauses inactive Free projects** after about a week of low database activity. Add a daily GitHub Actions job that runs a real database query. This lowers the risk but does not guarantee uptime, so check the app before and during the review period.
- Supabase Free allows 2 active projects and 500 MB of database per project. Confirm you have a slot free.
- Vercel Functions reject request bodies over 4.5 MB. The 2 MB import cap stays under it.

## 6. Architecture

```
Browser (Next.js + Tiptap)
  ├─ file parsed in browser: docx/md/txt → HTML → Tiptap JSON
  ▼
Next.js route handlers (Zod validation, session check)
  ▼
Supabase Postgres (RLS on every table) + Supabase Auth
```

- Parsing in the browser means no file storage service and no upload infrastructure. The original file is not kept.
- The Tiptap schema drops unsupported nodes. Never render imported HTML with `dangerouslySetInnerHTML`.
- Initialise the editor with `immediatelyRender: false` to avoid hydration errors.
- Use `@supabase/ssr` with `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Verify sessions with `getClaims()` in `proxy.ts`.
- The secret key is used only by the local seed script. It never reaches the browser or the repo.

### Data model

| Table | Columns |
|---|---|
| `profiles` | `id` (= auth user id), `email` (unique), `display_name` |
| `documents` | `id`, `owner_id`, `title`, `content` (jsonb), `version` (int), `created_at`, `updated_at` |
| `document_shares` | `document_id`, `user_id`, `role` (`editor` or `viewer`), `created_at`; primary key (`document_id`, `user_id`) |

Rules:
- Use `security definer` functions such as `is_owner(doc_id)` and `can_access(doc_id)` in policies. Policies on `documents` and `document_shares` that query each other directly will recurse.
- Editors may update only `title` and `content`. Block changes to `owner_id` with column privileges.
- A trigger increments `version` and sets `updated_at`.
- Deleting a document cascades to its shares.

### API

| Method and path | Purpose |
|---|---|
| `GET /api/documents` | List owned and shared |
| `POST /api/documents` | Create blank or from imported JSON |
| `GET /api/documents/:id` | Read one |
| `PATCH /api/documents/:id` | Save title or content with `version` |
| `DELETE /api/documents/:id` | Owner deletes |
| `GET`, `POST /api/documents/:id/shares` | List or add access |
| `DELETE /api/documents/:id/shares/:userId` | Remove access |

### Conflict handling

Each save sends the `version` it was based on. If it is stale, return `409`, stop autosave and ask the user to reload, keeping their text on screen to copy. This prevents silent overwrites without building real-time sync.

## 7. Errors and edge cases

| Case | Behaviour |
|---|---|
| Not signed in | Redirect to login; API returns 401 |
| No access or missing document | Same 404 page, so existence is not revealed |
| Wrong file type, over 2 MB, corrupt or empty file | Specific message; no document created |
| Invalid request body or content over 1 MB | 400 with a readable message |
| Network failure on save | Keep text in the editor, show Retry |
| Access removed while editing | Next save fails with a clear message |

## 8. Testing

**Required automated test:** access control, run against a test or local Supabase instance.
1. Alice creates a document.
2. Bob cannot read or update it.
3. Alice shares it with Bob.
4. Bob can read and update it, but cannot delete or re-share it.
5. Carol still cannot read it.

**If time allows:** unit tests for import conversion and title validation.

**Manual check on the live URL:** every format survives refresh; import one file of each type; run the sharing flow in two browser profiles.

## 9. Build plan

| Time | Work | Done when |
|---|---|---|
| 0:00–0:45 | Project setup, schema, RLS, seed script, first deploy | Live URL with working login |
| 0:45–2:00 | Dashboard, create, editor, rename, autosave | Formatting survives refresh |
| 2:00–2:45 | Sharing UI and API | Bob sees Alice's document |
| 2:45–3:30 | File import | All three types work |
| 3:30–4:15 | Errors, empty states, access test, keep-alive job | Test passes |
| 4:15–5:15 | README, notes, screenshots | A stranger can run it |
| 5:15–6:00 | Walkthrough video and submission folder | Links open in a private window |

Cut order if behind: P1 roles, `.docx` import, delete. Keep the core path and the access test.

## 10. Deliverables

- [ ] Source code, without `.env*` secrets or `node_modules`
- [ ] `README.md`: setup, environment variables, seeding, run, test, supported files, demo accounts
- [ ] `ARCHITECTURE.md`: priorities and tradeoffs
- [ ] `AI_WORKFLOW.md`: tools used, where they helped, what you changed or rejected, how you verified
- [ ] `SUBMISSION.md`: file list, what works, what is incomplete, next 2–4 hours
- [ ] `LIVE_URL.txt` and `VIDEO_URL.txt` (unlisted YouTube or Loom, 3–5 minutes)
- [ ] Screenshots if setup needs extra steps
- [ ] One Google Drive folder, shared so reviewers can open it

Keep a running log of AI mistakes while you build. It makes `AI_WORKFLOW.md` specific and truthful.

**Next 2–4 hours, if asked:** real-time co-editing with Yjs, version history, Markdown export.
