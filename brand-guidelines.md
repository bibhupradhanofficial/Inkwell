# Brand guidelines: Inkwell

**Companion file:** `prd.md`. "Inkwell" is a working name for this assignment, not an official Ajaia brand. Check trademark and domain availability before using it beyond the demo.

## 1. Foundation

**What it is:** a calm, focused place to write and share documents with your team.
**Tagline:** Write it. Share it. Done.

| Principle | In practice |
|---|---|
| Writing comes first | The page is the largest, quietest thing on screen |
| Status is always clear | Users can see if work is saved and who has access |
| Familiar over clever | Standard icons, shortcuts and placements |
| Honest about limits | Say what file import supports before the user picks a file |

## 2. Logo

A wordmark only: **Inkwell** in Source Serif 4 Semibold, Ink color, preceded by a solid Indigo circle (the drop of ink) about the height of a lowercase letter. Favicon: a white "I" on an Indigo rounded square. Keep clear space equal to the circle's width. Do not add gradients, shadows or outlines.

## 3. Color

Light theme only for this version.

| Token | Hex | Use |
|---|---|---|
| `ink` | `#1C1B22` | Body text, headings |
| `muted` | `#5F5C6B` | Secondary text, timestamps |
| `primary` | `#4B3FBF` | Primary buttons, links, focus ring |
| `primary-hover` | `#3B3199` | Hover and pressed |
| `primary-soft` | `#EEECFB` | Active toolbar button, Shared badge |
| `canvas` | `#F6F5F8` | App background |
| `surface` | `#FFFFFF` | Document page, cards, dialogs |
| `border` | `#E3E1E8` | Decorative dividers and card edges |
| `control-border` | `#85818F` | Input and secondary button outlines |
| `success` | `#1F7A4D` | Saved |
| `warning` / `warning-soft` | `#8A5A00` / `#FFF4D6` | Conflict and limit notices |
| `danger` | `#B3261E` | Errors, destructive actions |

**Contrast, checked against WCAG 2.x:** `ink` on white 17.1:1, `muted` on white 6.5:1, white on `primary` 7.6:1, `primary` on `primary-soft` 6.5:1, `success` on white 5.3:1, `warning` on `warning-soft` 5.4:1, `danger` on white 6.5:1. `control-border` on white is 3.8:1.

Never rely on color alone. Pair every status with text or an icon.

## 4. Typography

Both fonts are free and load through `next/font/google`.

- **Inter:** interface text.
- **Source Serif 4:** wordmark and document headings.
- Document body uses Inter for easy screen reading.

| Style | Size / line height | Weight |
|---|---|---|
| Document H1 | 32 / 40 px | 600 |
| Document H2 | 24 / 32 px | 600 |
| Document H3 | 20 / 28 px | 600 |
| Document body | 16 / 28 px | 400 |
| Page title | 24 / 32 px | 600 |
| UI text and buttons | 14 / 20 px | 500 |
| Caption and badge | 12 / 16 px | 500 |

## 5. Layout and shape

- Spacing scale: 4, 8, 12, 16, 24, 32, 48 px.
- Radius: 6 px for controls, 10 px for cards and dialogs, full for badges and avatars.
- Shadow: only on dialogs and menus. The document page uses a 1 px border.
- Document page: max width 760 px, padding 64 px (20 px on small screens).
- Top bar 56 px, sticky toolbar 44 px.

```
┌──────────────────────────────────────────────────────┐
│ ● Inkwell   Title            Saved ✓   [Share]  (A)  │
├──────────────────────────────────────────────────────┤
│ Undo Redo │ Style ▾ │ B  I  U │ • List  1. List      │
├──────────────────────────────────────────────────────┤
│                ┌────────────────────┐                │
│                │   Document page    │                │
│                └────────────────────┘                │
└──────────────────────────────────────────────────────┘
```

## 6. Components

| Component | Rules |
|---|---|
| Primary button | `primary` fill, white text; one per view |
| Secondary button | White, `control-border` outline, `ink` text |
| Destructive button | `danger` fill; always behind a confirmation |
| Toolbar button | 32×32 px, tooltip with shortcut, `aria-label`, `aria-pressed`, active state `primary-soft` |
| Input | 40 px high, visible label, error text below |
| Role badge | "Owner" (outlined), "Editor" or "Viewer" (`primary-soft`) |
| Document row | Title first; owner and updated time in `muted` |
| Share dialog | Email field, role menu if built, list of people with Remove |

**Focus:** 2 px `primary` outline with 2 px offset on every interactive element.
**Icons:** Lucide, 18 px in controls, 1.75 px stroke.
**Motion:** 120–160 ms fades only; respect `prefers-reduced-motion`.

## 7. Voice and copy

Plain, short and direct. Sentence case. Say what happened and what to do next. No exclamation marks, jargon or blame.

| Situation | Copy |
|---|---|
| Empty "My documents" | No documents yet. Create one or import a file. |
| Empty "Shared with me" | Nothing shared with you yet. |
| Saving | Saving… / Saved |
| Save failed | Couldn't save. Your text is still here. Retry |
| Version conflict | This document changed elsewhere. Copy your edits, then reload. |
| Import hint | .txt, .md or .docx, up to 2 MB. Images and tables are not imported. |
| Wrong file type | That file type isn't supported. Choose a .txt, .md or .docx file. |
| Unknown email | No account uses that email. Try a demo account. |
| Not found | This document doesn't exist or you don't have access. |
| Delete confirmation | Delete "{title}"? This can't be undone. |

Use these terms everywhere: **document** (not file or note), **share**, **owner**, **editor**, **viewer**, **import**.

## 8. Tailwind tokens (v4)

```css
@theme {
  --color-ink: #1c1b22;
  --color-muted: #5f5c6b;
  --color-primary: #4b3fbf;
  --color-primary-hover: #3b3199;
  --color-primary-soft: #eeecfb;
  --color-canvas: #f6f5f8;
  --color-surface: #ffffff;
  --color-border: #e3e1e8;
  --color-control-border: #85818f;
  --color-success: #1f7a4d;
  --color-warning: #8a5a00;
  --color-warning-soft: #fff4d6;
  --color-danger: #b3261e;
  --radius-control: 6px;
  --radius-card: 10px;
}
```
