# Project overview: Inkwell

## What it is
Inkwell is a lightweight collaborative document editor for internal teams, inspired by Google Docs. It is built for the Ajaia AI-Native Full Stack Developer assignment. It is not an official Ajaia product.

**Tagline:** Write it. Share it. Done.

## Core flow
Sign in → create or import → format → save → share → colleague opens and edits.

## Users
| User | Needs |
|---|---|
| Owner | Create, edit, rename, delete and share documents |
| Collaborator | Find documents shared with them, then read or edit |
| Reviewer | Test both roles quickly with seeded accounts |

## Constraints
- Build time: 6 hours maximum (the assignment asks for 4–6).
- Cost: ₹0. No paid service, plan or dependency, for the builder or reviewers.
- Depth over breadth. A small path that works beats many half-built features.

## P0: must ship
1. **Auth:** email and password sign-in. No public sign-up. Seeded users `alice@inkwell.test`, `bob@inkwell.test`, `carol@inkwell.test`. One-click demo fill on the login page.
2. **Dashboard:** "My documents" and "Shared with me" tabs; title, owner, updated time, role badge; New document and Import file.
3. **Editor:** bold, italic, underline; paragraph and H1–H3; bulleted and numbered lists; undo and redo.
4. **Rename:** inline, 1–120 characters; empty becomes "Untitled document".
5. **Saving:** autosave 1 s after typing stops, Ctrl/Cmd+S, visible save status, warning before leaving with unsaved changes.
6. **Import:** `.txt`, `.md`, `.docx` up to 2 MB become a new document. The title comes from the file name.
7. **Sharing:** owner shares by email, sees who has access and removes access.
8. **Persistence and access:** content survives refresh; access is enforced in the database.
9. **Delete:** owner only, with confirmation.
10. **Quality:** validation, error states, one automated access-control test, live deployment.

## P1: only after P0 is deployed
Viewer role (read-only editor, no toolbar) and a role choice in the share dialog.

## Out of scope
Do not build: real-time co-editing or cursors, comments, version history, public links, email invites, folders, search, images, tables, dark mode, offline mode, mobile editing polish. Narrow screens only need to stay readable.

## Definition of success
- A reviewer completes the core flow on the live URL in under 3 minutes with no setup.
- Formatting survives save, refresh and reopen.
- A user without access cannot read or change a document, even with direct API calls.

## Deliverables
Source code, `README.md`, `ARCHITECTURE.md`, `AI_WORKFLOW.md`, `SUBMISSION.md`, `LIVE_URL.txt`, `VIDEO_URL.txt` (3–5 minute walkthrough), screenshots if setup needs extra steps, all in one Google Drive folder.
