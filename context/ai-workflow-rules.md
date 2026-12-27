# AI workflow rules

## Read first
1. `project-overview.md`
2. `architecture-context.md`
3. `code-standards.md`
4. `ui-context.md`
5. `progress-tracker.md` (current state)

If files conflict, scope follows `project-overview.md` and data and API design follows `architecture-context.md`. Report the conflict to Bibhu.

## How to work
- Do one tracker task at a time.
- State a short plan and the files you will touch before large changes.
- Keep changes small and focused. No unrelated refactors.
- Check current official docs before using Next.js, Supabase, Tiptap or Tailwind APIs.
- Prefer the simplest solution that meets the requirement.

## Ask before
- Adding a dependency or external service.
- Changing the schema, API contract or permissions.
- Adding anything listed as out of scope.
- Deleting files or data, or rewriting git history.
- Deploying or pushing, unless Bibhu has asked for it.

## Never
- Use a paid service, or one that needs a card.
- Disable or weaken RLS, or use the secret key to get around a permission error.
- Put secrets in client code, logs, commits or these files.
- Delete, skip or weaken a test to make it pass.
- Claim something works without running it.

## Before marking a task done
1. `lint`, `typecheck`, `test` and `build` pass (those that exist so far).
2. The feature was exercised in a browser, or you say plainly that it was not.
3. Sharing and permission changes were checked with two different users.
4. `progress-tracker.md` is updated.

## Keep a record
In the tracker's AI log, note what AI generated, what was changed or rejected, why, and how it was verified. Record only what happened; `AI_WORKFLOW.md` is written from this log.

## Time
The limit is 6 hours. If a phase runs more than 30 minutes over, say so and propose a cut in this order: P1 viewer role, `.docx` import, delete. Never cut access control, saving, the access test or deployment.
