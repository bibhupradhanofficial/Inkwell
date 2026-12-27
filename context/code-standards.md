# Code standards

## TypeScript
- `strict: true`. No `any`; use `unknown` and narrow.
- Generate Supabase types if convenient; otherwise define row types once in `lib/types.ts`.
- Infer request types from Zod schemas.

## Naming
- Files: `kebab-case.tsx`. Components: `PascalCase`. Functions and variables: `camelCase`. Database: `snake_case`.
- Named exports, except where Next.js requires a default.

## Next.js
- Server Components by default. Add `"use client"` only for interactivity.
- Route handler and page `params` are a Promise; `await` them.
- Use `proxy.ts` (not `middleware.ts`) with an exported `proxy` function.
- The proxy refreshes the session and redirects signed-out page requests. API routes must return JSON 401, not a redirect.
- Each route handler checks the session itself; do not rely on the proxy alone.

## Supabase
- Create a new server client per request.
- Verify identity with `auth.getClaims()`; never trust `getSession()` on the server.
- Never use the secret key in app code. RLS is the authority on access.
- Every schema change goes in a new migration file.

## Tiptap
- One extension list in `lib/editor/extensions.ts`, used by the editor and import. Limit headings to levels 1–3 and disable StarterKit features that the toolbar does not offer (code, code block, blockquote, strike, horizontal rule, link).
- Set `immediatelyRender: false`.
- Read toolbar state with `useEditorState`.
- Store `editor.getJSON()`. Never store or inject raw HTML; no `dangerouslySetInnerHTML`.
- Load content when the editor is created; do not reset it after each save (the cursor would jump).

## Validation and errors
- Validate every request body and route id with Zod on the server. Client checks are for convenience.
- Title: trimmed, 1–120 characters. Content: root node `doc`, serialized size at most 1 MB.
- File: check extension and 2 MB limit before reading.
- Return the shared error shape. Never expose stack traces or database messages.
- Every failed user action shows a message and a way forward.

## Styling
- Tailwind utilities with theme tokens. Extract a component when markup repeats.

## Testing
- `tests/access.test.ts` signs in as the seeded users with the publishable key and checks: Bob cannot read or update Alice's document; after sharing he can read and update but cannot delete or re-share; Carol still sees nothing.
- The test creates its own document and removes it afterwards.
- Never test access control with the secret key, because it bypasses RLS.

## Scripts
`dev`, `build`, `lint` (ESLint CLI), `typecheck` (`tsc --noEmit`), `test`, `seed`.

## Git
- Small commits with `feat:`, `fix:`, `test:`, `docs:` or `chore:` prefixes.
- Commit the lockfile and `.env.example`. Never commit `.env.local` or keys.
