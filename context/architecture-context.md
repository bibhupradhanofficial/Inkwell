# Architecture context

## Stack
| Layer | Choice |
|---|---|
| App | Next.js (App Router), TypeScript |
| Styling | Tailwind CSS v4, Lucide icons |
| Editor | Tiptap v3 (`@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/html`) |
| Database and auth | Supabase Free: Postgres, Auth, Row Level Security (RLS) |
| Supabase client | `@supabase/supabase-js`, `@supabase/ssr` |
| Validation | Zod |
| Import | `mammoth` (.docx), `marked` (.md) |
| Tests | Vitest |
| Hosting and CI | Vercel Hobby, GitHub Actions |

No paid Tiptap extensions, Tiptap Cloud, file storage service or ORM.

## System
```
Browser: Next.js UI + Tiptap
  │  import: file → HTML → Tiptap JSON (all in the browser)
  ▼
Route handlers: session check + Zod validation
  ▼  (Supabase client carrying the user's session)
Postgres with RLS  +  Supabase Auth
```

## Folder structure
```
context/                      these six files
app/
  login/page.tsx
  (app)/documents/page.tsx    dashboard
  (app)/documents/[id]/page.tsx   editor
  api/documents/...           route handlers
components/{ui,editor,documents,sharing}/
lib/
  supabase/{client,server,proxy}.ts
  validation.ts
  import/                     file conversion
  editor/extensions.ts        one shared extension list
proxy.ts
supabase/migrations/0001_init.sql
scripts/seed.ts
tests/access.test.ts
.github/workflows/{ci,keepalive}.yml
```

## Database migration
`supabase/migrations/0001_init.sql`:

```sql
create schema if not exists private;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  display_name text not null
);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title text not null default 'Untitled document'
    check (char_length(title) between 1 and 120),
  content jsonb not null default '{"type":"doc","content":[{"type":"paragraph"}]}',
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.document_shares (
  document_id uuid not null references public.documents(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'editor' check (role in ('editor','viewer')),
  created_at timestamptz not null default now(),
  primary key (document_id, user_id)
);

create table public.heartbeat (id int primary key);
insert into public.heartbeat values (1);

-- Helpers live outside the exposed schema and avoid recursive policies.
create function private.is_owner(doc uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.documents
    where id = doc and owner_id = (select auth.uid()));
$$;

create function private.share_role(doc uuid) returns text
language sql stable security definer set search_path = '' as $$
  select role from public.document_shares
  where document_id = doc and user_id = (select auth.uid());
$$;

create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, display_name)
  values (new.id, lower(new.email),
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email,'@',1)));
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function private.handle_new_user();

create function private.touch_document() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.version := old.version + 1;
  new.updated_at := now();
  return new;
end $$;

create trigger documents_touch before update on public.documents
for each row execute function private.touch_document();

revoke execute on all functions in schema private from public;
grant usage on schema private to authenticated;
grant execute on function private.is_owner(uuid), private.share_role(uuid) to authenticated;

-- Explicit privileges. RLS then filters rows.
revoke all on public.profiles, public.documents, public.document_shares, public.heartbeat
  from anon, authenticated;
grant select on public.profiles to authenticated;
grant select, delete on public.documents to authenticated;
grant insert (owner_id, title, content) on public.documents to authenticated;
grant update (title, content) on public.documents to authenticated;
grant select, insert, delete on public.document_shares to authenticated;
grant select on public.heartbeat to anon;

alter table public.profiles enable row level security;
alter table public.documents enable row level security;
alter table public.document_shares enable row level security;
alter table public.heartbeat enable row level security;

create policy profiles_read on public.profiles for select to authenticated using (true);
create policy heartbeat_read on public.heartbeat for select to anon using (true);

create policy documents_read on public.documents for select to authenticated
  using (owner_id = (select auth.uid()) or private.share_role(id) is not null);
create policy documents_insert on public.documents for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy documents_update on public.documents for update to authenticated
  using (owner_id = (select auth.uid()) or private.share_role(id) = 'editor')
  with check (owner_id = (select auth.uid()) or private.share_role(id) = 'editor');
create policy documents_delete on public.documents for delete to authenticated
  using (owner_id = (select auth.uid()));

create policy shares_read on public.document_shares for select to authenticated
  using (user_id = (select auth.uid()) or private.is_owner(document_id));
create policy shares_insert on public.document_shares for insert to authenticated
  with check (private.is_owner(document_id) and user_id <> (select auth.uid()));
create policy shares_delete on public.document_shares for delete to authenticated
  using (private.is_owner(document_id));
```

Notes:
- `documents_read` checks `owner_id` directly, so `insert(...).select()` can return the new row.
- All signed-in users can read profiles (names and emails). This is an accepted choice for an internal directory with demo data.

## API contract
| Method and path | Body | Success |
|---|---|---|
| `GET /api/documents` | — | 200 `{ owned, shared }` |
| `POST /api/documents` | `{ title?, content? }` | 201 document |
| `GET /api/documents/:id` | — | 200 document + `role` |
| `PATCH /api/documents/:id` | `{ version, title?, content? }` | 200 `{ version, updatedAt }` |
| `DELETE /api/documents/:id` | — | 204 |
| `GET /api/documents/:id/shares` | — | 200 list (owner only) |
| `POST /api/documents/:id/shares` | `{ email, role? }` | 201 |
| `DELETE /api/documents/:id/shares/:userId` | — | 204 |

Errors use `{ "error": { "code": "...", "message": "..." } }`.

| Status | Code | When |
|---|---|---|
| 400 | `INVALID_INPUT` | Bad body, content over 1 MB, sharing with yourself |
| 401 | `UNAUTHENTICATED` | No session |
| 403 | `FORBIDDEN` | Can see the document but cannot do this action |
| 404 | `NOT_FOUND` | Missing or no access; unknown share email (`USER_NOT_FOUND`) |
| 409 | `VERSION_CONFLICT`, `ALREADY_SHARED` | Stale save or duplicate share |

## Save and conflict logic
1. The client sends the `version` it last received.
2. The server updates with `.eq('id', id).eq('version', version)`.
3. If no row changes, read the document: not visible → 404; different version → 409; same version → 403.
4. Only one save may be in flight. Queue the latest change and send it with the new version.
5. On 409, stop autosave, keep the text on screen and ask the user to reload.

## Import
Parse in the browser, then `POST /api/documents`. Convert `.md` with `marked` and `.docx` with `mammoth` to HTML, then `generateJSON` with the shared extension list. For `.txt`, build paragraph nodes directly so the text is never read as HTML. The original file is not stored.

## Environment variables
| Name | Where |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | app, CI, keep-alive |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | app, CI, keep-alive |
| `NEXT_PUBLIC_DEMO_PASSWORD` | login page (public by design, demo data only) |
| `SUPABASE_SECRET_KEY` | local seed script and tests only; never in Vercel client code or git |

## Deployment
1. Create the Supabase project and run the migration in the SQL editor.
2. Turn off public sign-ups.
3. Run `scripts/seed.ts` to create the three users (email already confirmed).
4. Import the GitHub repo into Vercel and set the public variables.
5. Enable `keepalive.yml`: a daily read of `heartbeat`. Supabase can still pause a quiet Free project, so check the live app during the review period.
