# UI context

## Design principles
1. Writing comes first: the page is the largest, quietest element.
2. Status is always clear: save state and access are visible.
3. Familiar over clever: standard icons, shortcuts and placements.
4. Honest about limits: show import support before file selection.

Light theme only.

## Tokens (Tailwind v4)
```css
@theme {
  --color-ink: #1c1b22;            /* text */
  --color-muted: #5f5c6b;          /* secondary text */
  --color-primary: #4b3fbf;        /* buttons, links, focus */
  --color-primary-hover: #3b3199;
  --color-primary-soft: #eeecfb;   /* active tool, badges */
  --color-canvas: #f6f5f8;         /* app background */
  --color-surface: #ffffff;        /* page, cards, dialogs */
  --color-border: #e3e1e8;         /* dividers */
  --color-control-border: #85818f; /* inputs, secondary buttons */
  --color-success: #1f7a4d;
  --color-warning: #8a5a00;
  --color-warning-soft: #fff4d6;
  --color-danger: #b3261e;
  --radius-control: 6px;
  --radius-card: 10px;
}
```
Use tokens only. No raw hex values in components.

## Typography
Load with `next/font/google`: **Inter** for UI and body; **Source Serif 4** for the wordmark and document headings.

| Style | Size / line | Weight |
|---|---|---|
| Document H1 | 32 / 40 | 600 |
| Document H2 | 24 / 32 | 600 |
| Document H3 | 20 / 28 | 600 |
| Document body | 16 / 28 | 400 |
| Page title | 24 / 32 | 600 |
| UI and buttons | 14 / 20 | 500 |
| Caption, badge | 12 / 16 | 500 |

Tailwind resets heading and list styles, so style `.ProseMirror` headings, `ul` and `ol` explicitly.

## Layout
- Spacing: 4, 8, 12, 16, 24, 32, 48 px.
- Top bar 56 px; sticky toolbar 44 px.
- Document page: max width 760 px, padding 64 px (20 px on small screens), 1 px border, no shadow.
- Shadows only on dialogs and menus.

## Logo
"Inkwell" in Source Serif 4 Semibold, `ink`, with a solid `primary` circle before it. Favicon: white "I" on a `primary` rounded square.

## Screens
**Login:** centered card with wordmark, tagline, email, password, Sign in, and three demo-account buttons that fill the form.

**Dashboard (`/documents`):** top bar with wordmark and user menu (sign out); New document (primary) and Import file (secondary); two tabs; rows with title, owner, updated time and role badge.

**Editor (`/documents/:id`):**
```
● Inkwell  ‹ Back   Title        Saved ✓   [Share]  (A)
Undo Redo │ Style ▾ │ B  I  U │ • List  1. List
              ┌──────────────────────┐
              │    Document page     │
              └──────────────────────┘
```
Share shows for the owner only. Delete sits in the owner's row or document menu.

**Share dialog:** email field, Share button, people with access and Remove. Role menu only with P1.

**Import dialog:** file picker, supported types and limit, progress and error text.

## Components
| Component | Rule |
|---|---|
| Primary button | `primary` fill, white text, one per view |
| Secondary button | White, `control-border`, `ink` |
| Destructive button | `danger`, always confirmed |
| Toolbar button | 32×32, tooltip with shortcut, `aria-label`, `aria-pressed`, active `primary-soft` |
| Input | 40 px, visible label, error below |
| Badge | Owner outlined; Editor and Viewer `primary-soft` |

## States every data view needs
Loading (skeleton), empty, error with Retry, and success.

## Accessibility
- 2 px `primary` focus outline, 2 px offset.
- Full keyboard use; dialogs trap focus and close with Escape.
- Save status uses `aria-live="polite"`.
- Never signal state by color alone.
- Icons: Lucide, 18 px, 1.75 stroke. Motion 120–160 ms fades; respect reduced motion.

## Copy
Plain, sentence case, no exclamation marks or blame. Terms: document, share, owner, editor, viewer, import.

| Situation | Text |
|---|---|
| Empty owned | No documents yet. Create one or import a file. |
| Empty shared | Nothing shared with you yet. |
| Saving | Saving… / Saved |
| Save failed | Couldn't save. Your text is still here. Retry |
| Conflict | This document changed elsewhere. Copy your edits, then reload. |
| Import hint | .txt, .md or .docx, up to 2 MB. Images and tables are not imported. |
| Wrong type | That file type isn't supported. Choose a .txt, .md or .docx file. |
| Unknown email | No account uses that email. Try a demo account. |
| Not found | This document doesn't exist or you don't have access. |
| Delete | Delete "{title}"? This can't be undone. |
