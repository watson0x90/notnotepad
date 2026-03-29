# NotNotepad — VS Code Extension Spec Sheet

> A rich, Tiptap-powered editor for `.txt` and `.md` files inside Visual Studio Code.
> Version: 0.1.0 (MVP)

---

## Code References

All implementation decisions should be grounded in the local reference material cloned into the `code_references/` folder:

| Reference | Path | Purpose |
|---|---|---|
| Tiptap Source | `code_references/tiptap/` | Extension internals, ProseMirror schema, node/mark definitions |
| Tiptap Docs Site | `code_references/tiptap-docs/` | Official API docs, extension guides, configuration examples |

**How to use these during a Claude CLI coding session:**

- When implementing any Tiptap feature, ask Claude to read the relevant file from `code_references/tiptap/packages/` before writing code.
- When configuring extensions (StarterKit, Markdown, etc.), reference `code_references/tiptap-docs/` for accurate option names.
- Prefer reading source over guessing — Tiptap's API surface changes across versions.

---

## Project Overview

| Property | Value |
|---|---|
| Extension Name | `notnotepad` |
| Display Name | NotNotepad |
| Publisher | _(your publisher ID)_ |
| VS Code Engine | `^1.85.0` |
| Language | TypeScript |
| Bundler | esbuild |
| Webview Bundler | Vite |
| File Targets | `.md`, `.txt` |
| Editor Type | `CustomTextEditorProvider` |

---

## Goals

1. Replace the default VS Code plain-text/markdown editor with a rich Tiptap editing experience.
2. Provide a full **ribbon toolbar** (like Word / Notion) so formatting is always one click away.
3. Round-trip `.md` files faithfully — load Markdown → Tiptap doc model → save back as clean Markdown.
4. Respect VS Code's theming (light, dark, high-contrast) via CSS variables.
5. Keep the extension non-destructive — users can always switch back to the default editor.

---

## Architecture

```
┌─────────────────────────────────────────────────────┐
│                   VS Code Extension Host (Node.js)  │
│                                                     │
│  NotNotepadEditorProvider                           │
│  ├── resolveCustomTextEditor()                      │
│  │     ├── Read file from disk                      │
│  │     ├── Create WebviewPanel                      │
│  │     └── postMessage({ type: 'init', content })   │
│  │                                                  │
│  ├── onDidChangeTextDocument()                      │
│  │     └── postMessage({ type: 'update', content }) │
│  │                                                  │
│  └── _onWebviewMessage()                            │
│        └── type: 'edit' → WorkspaceEdit → applyEdit│
└─────────────────────────────────────────────────────┘
              ▲  postMessage / onMessage  ▼
┌─────────────────────────────────────────────────────┐
│                   Webview (Browser Sandbox)         │
│                                                     │
│  ┌──────────────────────────────────────────────┐   │
│  │  Ribbon Toolbar (React or Vanilla TS)        │   │
│  │  [B] [I] [U] [~~] | [H1][H2][H3] | [ul][ol] │   │
│  │  [link] [img] [blockquote] [code] [table]... │   │
│  └──────────────────────────────────────────────┘   │
│                                                     │
│  ┌──────────────────────────────────────────────┐   │
│  │  Tiptap Editor (ProseMirror under the hood)  │   │
│  │  - StarterKit                                │   │
│  │  - Markdown extension (tiptap-markdown)      │   │
│  │  - Table, Link, Image, Highlight, etc.       │   │
│  └──────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────┘
```

### Message Protocol

All communication between the extension host and the webview uses `postMessage`. Keep it typed:

```typescript
// Shared types (shared/protocol.ts)
type ExtensionMessage =
  | { type: 'init';   content: string; fileType: 'md' | 'txt' }
  | { type: 'update'; content: string }
  | { type: 'theme';  theme: 'light' | 'dark' | 'high-contrast' };

type WebviewMessage =
  | { type: 'edit';  content: string }
  | { type: 'ready' };
```

---

## Features

### MVP (v0.1)

- [x] Register as Custom Text Editor for `.md` and `.txt`
- [x] Load file content into Tiptap on open
- [x] Save Tiptap content back to file on edit (debounced, ~300ms)
- [x] Full ribbon toolbar (see Ribbon Spec below)
- [x] VS Code theme integration (light/dark/high-contrast)
- [x] Markdown round-trip fidelity for `.md` files
- [x] Plain text output for `.txt` files

### Post-MVP

- [ ] Slash commands (`/h1`, `/table`, `/code`)
- [ ] Drag-and-drop image insertion
- [ ] Word count / reading time in status bar
- [ ] Floating bubble menu on text selection
- [ ] Custom fonts / font size picker
- [ ] Split view (source ↔ rich editor)
- [ ] Find & Replace within the webview

---

## Ribbon Toolbar Spec

The ribbon is a full-width toolbar pinned to the top of the webview, always visible. It is divided into logical groups separated by vertical dividers.

### Group Layout

```
[ Text Style ▾ ] | [ B ] [ I ] [ U ] [ S ] | [ H1 ] [ H2 ] [ H3 ] | [ • ] [ 1. ] [ ❝ ] [ — ] | [ Link ] [ Code ] [ Table ] [ Image ] | [ Align ◂ ▸ ☰ ] | [ Undo ] [ Redo ]
```

### Group Definitions

#### Group 1 — Paragraph Style (Dropdown)
| Label | Action |
|---|---|
| Paragraph | `setParagraph()` |
| Heading 1 | `setHeading({ level: 1 })` |
| Heading 2 | `setHeading({ level: 2 })` |
| Heading 3 | `setHeading({ level: 3 })` |
| Heading 4 | `setHeading({ level: 4 })` |
| Code Block | `setCodeBlock()` |

#### Group 2 — Inline Formatting
| Button | Tiptap Command | Shortcut |
|---|---|---|
| **B** Bold | `toggleBold()` | Ctrl+B |
| _I_ Italic | `toggleItalic()` | Ctrl+I |
| U Underline | `toggleUnderline()` | Ctrl+U |
| ~~S~~ Strikethrough | `toggleStrike()` | Ctrl+Shift+X |
| `</>` Inline Code | `toggleCode()` | Ctrl+E |
| ▲ Superscript | `toggleSuperscript()` | — |
| ▼ Subscript | `toggleSubscript()` | — |

#### Group 3 — Headings (Quick Access)
| Button | Action |
|---|---|
| H1 | `setHeading({ level: 1 })` |
| H2 | `setHeading({ level: 2 })` |
| H3 | `setHeading({ level: 3 })` |

#### Group 4 — Lists & Blocks
| Button | Tiptap Command |
|---|---|
| • Bullet List | `toggleBulletList()` |
| 1. Ordered List | `toggleOrderedList()` |
| ❝ Blockquote | `toggleBlockquote()` |
| — Horizontal Rule | `setHorizontalRule()` |

#### Group 5 — Insert
| Button | Behavior |
|---|---|
| Link | Open inline link popover (URL + label) |
| Code Block | `setCodeBlock()` with optional language picker |
| Table | Open grid picker (rows × cols), insert table |
| Image | Open URL input or file picker (base64 embed for now) |

#### Group 6 — Text Alignment
| Button | Tiptap Command |
|---|---|
| ◂ Left | `setTextAlign('left')` |
| ☰ Center | `setTextAlign('center')` |
| ▸ Right | `setTextAlign('right')` |
| ☱ Justify | `setTextAlign('justify')` |

#### Group 7 — History
| Button | Tiptap Command | Shortcut |
|---|---|---|
| ↩ Undo | `undo()` | Ctrl+Z |
| ↪ Redo | `redo()` | Ctrl+Shift+Z |

### Ribbon Styling Rules

- Background: `var(--vscode-editorGroupHeader-tabsBackground)`
- Foreground: `var(--vscode-foreground)`
- Active/pressed button: `var(--vscode-toolbar-activeBackground)`
- Hover: `var(--vscode-toolbar-hoverBackground)`
- Dividers: `var(--vscode-editorGroup-border)`
- Height: `36px`
- Button size: `28px × 28px`
- Icon style: VS Code Codicons (`@vscode/codicons`)

---

## Tiptap Extension List

Reference `code_references/tiptap/packages/` for each extension's source.

```typescript
import StarterKit from '@tiptap/starter-kit'
import { Markdown } from 'tiptap-markdown'       // MD serialization
import Underline from '@tiptap/extension-underline'
import Link from '@tiptap/extension-link'
import Image from '@tiptap/extension-image'
import Table from '@tiptap/extension-table'
import TableRow from '@tiptap/extension-table-row'
import TableCell from '@tiptap/extension-table-cell'
import TableHeader from '@tiptap/extension-table-header'
import TextAlign from '@tiptap/extension-text-align'
import Superscript from '@tiptap/extension-superscript'
import Subscript from '@tiptap/extension-subscript'
import Highlight from '@tiptap/extension-highlight'
import CharacterCount from '@tiptap/extension-character-count'
```

---

## File Handling

### Markdown (`.md`)

- **Load:** Raw file string → `tiptap-markdown` deserializer → Tiptap JSON doc
- **Save:** Tiptap JSON doc → `tiptap-markdown` serializer → Raw Markdown string → write to disk
- Preserve frontmatter (YAML `---` blocks) as a literal code block or passthrough node

### Plain Text (`.txt`)

- **Load:** Raw string → wrap in a single `<p>` or pass through `setText()`
- **Save:** `editor.getText()` → write to disk
- No markdown syntax applied; all formatting is webview-only (not persisted structurally)

---

## Project File Structure

```
notnotepad/
├── package.json                  # Extension manifest
├── tsconfig.json
├── esbuild.js                    # Extension host bundler
├── vite.config.ts                # Webview bundler
│
├── src/
│   ├── extension.ts              # activate(), registers provider
│   ├── NotNotepadProvider.ts     # CustomTextEditorProvider impl
│   └── shared/
│       └── protocol.ts           # Shared message types
│
├── webview/
│   ├── index.html                # Webview entry point
│   ├── main.ts                   # Tiptap init + message wiring
│   ├── ribbon/
│   │   ├── Ribbon.ts             # Ribbon component
│   │   └── ribbon.css            # Ribbon styles (VS Code vars)
│   └── editor/
│       ├── editor.ts             # Tiptap editor setup
│       └── editor.css            # Editor styles
│
├── code_references/              # LOCAL REFERENCE — DO NOT MODIFY
│   ├── tiptap/                   # Tiptap source repo
│   └── tiptap-docs/              # Tiptap documentation site
│
└── media/
    └── icon.png                  # Extension icon
```

---

## Extension Manifest (`package.json`) Key Fields

```json
{
  "name": "notnotepad",
  "displayName": "NotNotepad",
  "description": "A rich Tiptap-powered editor for .md and .txt files",
  "version": "0.1.0",
  "engines": { "vscode": "^1.85.0" },
  "categories": ["Other"],
  "activationEvents": [],
  "main": "./dist/extension.js",
  "contributes": {
    "customEditors": [
      {
        "viewType": "notnotepad.editor",
        "displayName": "NotNotepad",
        "selector": [
          { "filenamePattern": "*.md" },
          { "filenamePattern": "*.txt" }
        ],
        "priority": "default"
      }
    ],
    "commands": [
      {
        "command": "notnotepad.openDefault",
        "title": "NotNotepad: Open with Default Editor"
      }
    ]
  }
}
```

---

## Key Implementation Notes

### Debounced Saving
Do not save on every keystroke. Debounce edits by ~300ms to avoid hammering the file system and triggering VS Code's file watcher loop.

```typescript
// In webview/main.ts
editor.on('update', debounce(({ editor }) => {
  const content = editor.storage.markdown.getMarkdown(); // for .md
  vscode.postMessage({ type: 'edit', content });
}, 300));
```

### External File Change Handling
When another process (git, terminal) modifies the file, VS Code fires `onDidChangeTextDocument`. Re-send content to the webview only if the change did not originate from the webview itself. Use a dirty flag to prevent echo loops.

### Theme Sync
Read VS Code's current theme on init and on `onDidChangeActiveColorTheme`. Pass it to the webview so it can apply the correct CSS class (`vscode-light`, `vscode-dark`, `vscode-high-contrast`).

### Undo/Redo
Use Tiptap's built-in undo/redo (ProseMirror History plugin, included in StarterKit). Do NOT attempt to integrate with VS Code's undo stack — this is extremely complex and not worth it for v0.1. Document this limitation in the README.

### Webview Security
Always set:
```typescript
webview.options = {
  enableScripts: true,
  localResourceRoots: [context.extensionUri]
};
```
Use `webview.asWebviewUri()` for all local asset paths. Never use inline `javascript:` handlers.

---

## Development Commands

```bash
# Install dependencies
npm install

# Build extension host
npm run build:ext      # esbuild src/extension.ts → dist/extension.js

# Build webview
npm run build:web      # vite build webview/ → dist/webview/

# Watch mode (both)
npm run watch

# Package for marketplace
vsce package

# Launch Extension Development Host
# Press F5 in VS Code with the project open
```

---

## Claude CLI Session Tips

When working on this project in a Claude CLI session:

1. **Start every session by stating:** "We are building the NotNotepad VS Code extension. The spec is in `NotNotepad_Spec.md`. Tiptap source is in `code_references/tiptap/` and the docs site is in `code_references/tiptap-docs/`."

2. **Before implementing any Tiptap feature**, ask Claude to read the relevant package source: e.g. _"Read `code_references/tiptap/packages/extension-link/src/link.ts` before implementing the link ribbon button."_

3. **Reference the protocol types** in `src/shared/protocol.ts` to keep message passing consistent.

4. **Build incrementally:** Get the basic webview loading first, then wire up saving, then add ribbon buttons one group at a time.

5. **Test round-tripping early:** Write a unit test for Markdown → Tiptap → Markdown before building the full UI.

---

## Success Criteria for MVP

- [ ] Opening a `.md` file defaults to NotNotepad
- [ ] All ribbon buttons function correctly and reflect active state
- [ ] File is saved correctly on edit with no data loss
- [ ] Markdown round-trips without corruption on a reference test document
- [ ] Extension respects VS Code light and dark themes
- [ ] No console errors in the Extension Development Host
