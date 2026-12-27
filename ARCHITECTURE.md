# Architecture: Inkwell

## Priorities

Inkwell was scoped for a 6-hour build and ₹0 operating cost. Every decision favors a single reliable collaborative path (`sign in → create or import → format → save → share → colleague edits`) with database-enforced access control over breadth of features.

## System overview

```text
Browser (Next.js App Router + Tiptap v3)
  ├─ File import (.txt / .md / .docx) parsed client-side → Tiptap JSON
  ▼
Next.js Route Handlers (/api/documents, /api/documents/[id], /shares)
  ├─ Session verified via supabase.auth.getClaims()
  ├─ Request params & body validated with Zod
  ▼
Supabase Postgres (RLS + triggers) + Supabase Auth
```

- **Auth & routing:** `proxy.ts` delegates to `lib/supabase/proxy.ts` to refresh cookies and verify `auth.getClaims()`, redirecting unauthenticated page requests to `/login`. API routes never rely on the proxy alone: each handler verifies `auth.getClaims()` and returns JSON `401` (`UNAUTHENTICATED`), never a redirect.
- **Secret isolation:** `SUPABASE_SECRET_KEY` is used solely by `scripts/seed.ts` locally. All app requests, route handlers, and `tests/access.test.ts` run with `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` under the caller's session.

## Data model

Defined in [`supabase/migrations/0001_init.sql`](./supabase/migrations/0001_init.sql):

- `public.profiles` (`id`, `email`, `display_name`): synced from `auth.users` via `private.handle_new_user()`.
- `public.documents` (`id`, `owner_id`, `title`, `content`, `version`, `created_at`, `updated_at`): title constrained to 1–120 characters; `private.touch_document()` increments `version` and updates `updated_at` on every update.
- `public.document_shares` (`document_id`, `user_id`, `role`, `created_at`): composite primary key `(document_id, user_id)`; cascades when a document or profile is deleted.
- `public.heartbeat` (`id`): single-row table readable by `anon` for the daily keep-alive check.

## Access control

- **Row Level Security (RLS)** is enabled on every table. Non-recursive `security definer` helpers (`private.is_owner(doc)` and `private.share_role(doc)`) break circular references between `documents` and `document_shares`.
- **Column-level privileges** allow `authenticated` to update only `title` and `content`, preventing collaborators from reassigning `owner_id`.
- **Visibility rules:** Owners can read, edit, rename, share, and delete. Shared `editor` users can read, edit, and rename, but cannot share or delete (`403 FORBIDDEN`). Unauthorized users receive `404 NOT_FOUND` on document and share endpoints so document existence is not leaked.

## Key tradeoffs

1. **Client-side import parsing instead of file uploads:** `marked`, `mammoth`, and `@tiptap/html` (`generateJSON`) are lazy-loaded only when the Import dialog opens. No object storage is required, and raw imported HTML is never injected into the DOM. Unsupported elements (images, tables) are dropped by the shared Tiptap schema (`lib/editor/extensions.ts`).
2. **Optimistic version check instead of real-time sync:** `DocumentEditor` serializes saves through one in-flight `PATCH` loop using `version`. Concurrent edits from another session return `409 VERSION_CONFLICT`, halting autosave while keeping unsaved text on screen to copy. This avoids CRDT/WebSocket complexity and paid services within the timebox.
3. **Internal directory visibility on `profiles`:** All signed-in users can read `public.profiles` (`id`, `email`, `display_name`). This is an intentional tradeoff for an internal demo tool so sharing by email works directly without invite tokens or a separate user-search service.
