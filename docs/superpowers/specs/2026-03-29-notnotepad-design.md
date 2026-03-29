# NotNotepad — VS Code Extension Design Spec

> A rich, Tiptap-powered editor for `.txt` and `.md` files inside Visual Studio Code.
> Date: 2026-03-29

---

## Decisions Summary

| Decision | Choice |
|---|---|
| Webview framework | React |
| Bundler strategy | Dual (esbuild for extension host, Vite for webview) |
| Ribbon layout | Two-row grouped toolbar |
| `.txt` file handling | Full toolbar with "plain text mode" banner |
| Markdown round-trip | Normalized output, preserve YAML frontmatter verbatim |
| Image insertion | URL input + workspace-relative copy to `assets/` |
| Testing | Full suite — Vitest (unit) + @vscode/test-electron (integration) |
| Theming | VS Code CSS variables directly, no custom theme system |
| Protocol | Typed postMessage with `ready` handshake |

---

## Architecture

### Extension Host (Node.js)

```
extension.ts
└── activate() → registers NotNotepadEditorProvider

NotNotepadEditorProvider (CustomTextEditorProvider)
├── resolveCustomTextEditor(document, webviewPanel)
│   ├── Read document.getText()
│   ├── Detect fileType from uri (.md | .txt)
│   ├── Extract & store frontmatter (if .md) via FrontmatterHandler
│   ├── Configure webview (scripts, localResourceRoots)
│   ├── Set webview HTML (loads React app)
│   └── Post { type: 'init', content, fileType }
│
├── onDidChangeTextDocument(e)
│   └── if not self-edit (_skipNextUpdate guard) → post { type: 'update' }
│
└── onWebviewMessage(msg)
     ├── type: 'edit' → WorkspaceEdit → applyEdit()
     ├── type: 'ready' → send init
     └── type: 'insertImage' → ImageHandler → post imageInserted

ImageHandler (utility)
└── copyToAssets(sourceUri, documentUri) → relativePath

FrontmatterHandler (utility)
├── extract(raw) → { frontmatter, body }
└── restore(frontmatter, body) → raw
```

### Webview (React + Tiptap)

```
App.tsx
├── Manages VS Code API messaging
├── Holds editor instance ref
└── Renders:
    ├── <Ribbon editor={editor} fileType={fileType} />
    ├── <TxtBanner />  (if fileType === 'txt')
    └── <Editor content={content} fileType={fileType} />

Editor.tsx
├── Initializes Tiptap with extensions
├── onUpdate → debounced postMessage({ type: 'edit' }) at 300ms
└── Listens for external content updates

Ribbon.tsx
├── Two-row layout
│   Row 1: [Paragraph ▾] | [B][I][U][S][</>][X²][X₂] | [H1][H2][H3] | ── [↩][↪]
│   Row 2: [•][1.][❝][—] | [Link][Code][Table][Image] | [◂][☰][▸][☱]
├── Queries editor.isActive() for button highlight states
└── Subcomponents: LinkPopover, TablePicker, ImageDialog
```

### Communication

```
Extension Host  ◄──postMessage──►  Webview

Host → Webview:
  { type: 'init',          content: string, fileType: 'md' | 'txt' }
  { type: 'update',        content: string }
  { type: 'theme',         theme: 'light' | 'dark' | 'high-contrast' }
  { type: 'imageInserted',  src: string, alt: string }

Webview → Host:
  { type: 'ready' }
  { type: 'edit',         content: string }
  { type: 'insertImage',  mode: 'url' | 'file' }
```

Echo loop prevention: a `_skipNextUpdate` boolean flag per webview instance. Set to `true` before applying a webview-originated `WorkspaceEdit`, reset after `onDidChangeTextDocument` fires.

---

## Message Handshake

1. VS Code calls `resolveCustomTextEditor`
2. Host sets webview HTML (React app)
3. React mounts, sends `{ type: 'ready' }`
4. Host receives `ready`, sends `{ type: 'init', content, fileType }`
5. Webview initializes Tiptap with content
6. Subsequent edits flow via `edit` / `update` messages

This prevents race conditions where the host posts before the webview listener is attached.

---

## File Handling

### Markdown (`.md`)

- **Load:** Raw file → `FrontmatterHandler.extract()` → body sent to webview → `@tiptap/markdown` deserializes to Tiptap JSON
- **Save:** Tiptap JSON → `@tiptap/markdown` serializes to Markdown string → `FrontmatterHandler.restore(frontmatter, body)` → write to disk
- Frontmatter (`---` blocks) is stored on the host side and never enters the editor. Only the first `---...---` block at file position 0 is treated as frontmatter.
- Output is normalized (consistent `#` headings, `-` lists) — semantic fidelity, not cosmetic fidelity.

### Plain Text (`.txt`)

- **Load:** Raw string → sent to webview → Tiptap `setContent()` as plain text
- **Save:** `editor.getText()` → write to disk
- Full toolbar is available for visual formatting, but a banner reads: **"Plain text mode — formatting is visual only"**
- Formatting is not persisted; only plain text is saved

---

## Ribbon Toolbar

### Layout: Two-Row Grouped

**Row 1** — Text styling, headings, undo/redo:
```
[Paragraph ▾] | [B] [I] [U] [S] [</>] [X²] [X₂] | [H1] [H2] [H3] | ────── [↩] [↪]
```

**Row 2** — Lists, blocks, insert, alignment:
```
[•] [1.] [❝] [—] | [🔗 Link] [{;} Code] [⊞ Table] [🖼 Image] | [◂] [☰] [▸] [☱]
```

### Button Groups

#### Group 1 — Paragraph Style (Dropdown)
| Label | Action |
|---|---|
| Paragraph | `setParagraph()` |
| Heading 1–4 | `setHeading({ level })` |
| Code Block | `setCodeBlock()` |

#### Group 2 — Inline Formatting
| Button | Command | Shortcut |
|---|---|---|
| **B** | `toggleBold()` | Ctrl+B |
| *I* | `toggleItalic()` | Ctrl+I |
| U | `toggleUnderline()` | Ctrl+U |
| ~~S~~ | `toggleStrike()` | Ctrl+Shift+X |
| `</>` | `toggleCode()` | Ctrl+E |
| X² | `toggleSuperscript()` | — |
| X₂ | `toggleSubscript()` | — |

#### Group 3 — Headings (Quick Access)
H1, H2, H3 → `setHeading({ level })`

#### Group 4 — Lists & Blocks
| Button | Command |
|---|---|
| • Bullet List | `toggleBulletList()` |
| 1. Ordered List | `toggleOrderedList()` |
| ❝ Blockquote | `toggleBlockquote()` |
| — Horizontal Rule | `setHorizontalRule()` |

#### Group 5 — Insert
| Button | Behavior |
|---|---|
| Link | Opens LinkPopover (URL + label input) |
| Code Block | `setCodeBlock()` with optional language picker |
| Table | Opens TablePicker (grid picker for rows x cols) |
| Image | Opens ImageDialog (URL input or local file trigger) |

#### Group 6 — Text Alignment
Left, Center, Right, Justify → `setTextAlign()`

#### Group 7 — History
Undo (`undo()`, Ctrl+Z), Redo (`redo()`, Ctrl+Shift+Z)

### Styling
- Height: ~72px (two rows of 36px)
- Button size: 28px x 28px
- Background: `var(--vscode-editorGroupHeader-tabsBackground)`
- Foreground: `var(--vscode-foreground)`
- Active button: `var(--vscode-toolbar-activeBackground)`
- Hover: `var(--vscode-toolbar-hoverBackground)`
- Dividers: `var(--vscode-editorGroup-border)`
- Icons: VS Code Codicons (`@vscode/codicons`)

### Active State Tracking
A `useEditorState` React hook subscribes to Tiptap's `selectionUpdate` and `transaction` events and returns which marks/nodes are currently active. This drives the highlighted state of ribbon buttons.

---

## Image Insertion Flow

```
User clicks Image button
    │
    ▼
ImageDialog shows: [Paste URL] [Local File]
    │                    │
    ▼                    ▼
URL mode:            File mode:
User types URL       Webview posts { type: 'insertImage', mode: 'file' }
    │                    │
    ▼                    ▼
Editor inserts       Host opens vscode.window.showOpenDialog()
Image node with      filters: png, jpg, gif, svg, webp
URL as src                │
                          ▼
                     ImageHandler:
                     1. Get document's parent directory
                     2. Create ./assets/ if not exists
                     3. Copy file → assets/{timestamp}-{name}.ext
                     4. Compute relative path from document
                          │
                          ▼
                     Host posts { type: 'imageInserted', src, alt }
                          │
                          ▼
                     Webview inserts Image node
                     Markdown output: ![alt](./assets/timestamp-name.ext)
```

- Timestamp prefix avoids filename collisions
- `assets/` is sibling to the document (co-located)
- Alt text defaults to filename without extension
- If `assets/` creation fails, show error and fall back to URL-only

---

## Tiptap Extensions

```typescript
StarterKit.configure({
  heading: { levels: [1, 2, 3, 4] },
})
Underline
Superscript
Subscript
Highlight.configure({ multicolor: false })
Link.configure({
  openOnClick: false,
  HTMLAttributes: { rel: 'noopener noreferrer' },
})
Table.configure({ resizable: true })
TableRow
TableCell
TableHeader
TextAlign.configure({ types: ['heading', 'paragraph'] })
Image.configure({ inline: false, allowBase64: false })
Markdown.configure({
  html: false,              // No raw HTML in serialized output
  transformPastedText: true,  // Convert pasted MD text to rich content
  transformCopiedText: true,  // Copy as MD text
})
// Note: When users paste HTML from a browser, Tiptap's ProseMirror clipboard
// handling converts it to its internal node model (paragraphs, bold, links, etc.)
// which then serializes cleanly to Markdown. The html:false flag only affects
// the Markdown serializer output — it won't emit raw HTML tags.
CharacterCount
```

---

## Theme Integration

- Use VS Code CSS variables directly — no custom theme palettes
- Webview `<body>` receives `vscode-light`, `vscode-dark`, or `vscode-high-contrast` class automatically
- Host sends `{ type: 'theme' }` on init and on `onDidChangeActiveColorTheme`
- All component styles reference `var(--vscode-*)` tokens

Key variable mappings:
```
Ribbon bg:       var(--vscode-editorGroupHeader-tabsBackground)
Editor bg:       var(--vscode-editor-background)
Editor fg:       var(--vscode-editor-foreground)
Selection:       var(--vscode-editor-selectionBackground)
TxtBanner bg:    var(--vscode-editorInfo-background)
Input bg:        var(--vscode-input-background)
Input border:    var(--vscode-input-border)
```

---

## Testing Strategy

### Tier 1: Unit Tests (Vitest)

| Test File | Coverage |
|---|---|
| `frontmatter.test.ts` | Extract/restore YAML frontmatter, missing frontmatter, empty body, `---` inside code blocks |
| `markdown-roundtrip.test.ts` | Reference MD → Tiptap → MD for headings, lists, bold/italic nesting, links, images, tables, code blocks, blockquotes, horizontal rules |
| `protocol.test.ts` | Type guards for message validation, reject malformed messages |
| `imageHandler.test.ts` | Path computation, collision avoidance, relative paths across nested directories |

### Tier 2: Integration Tests (@vscode/test-electron)

| Test File | Coverage |
|---|---|
| `extension.test.ts` | Activation, provider registration, opens for `.md` and `.txt` |
| `editor.test.ts` | Open `.md` → webview loads → edit → disk updates. Open `.txt` → plain text save. Frontmatter preservation through edit cycle. |
| `theme.test.ts` | Change theme → webview receives theme message |

### Infrastructure
- `test/fixtures/` — sample `.md` and `.txt` files for edge cases
- `npm test` — unit tests (Vitest)
- `npm run test:integration` — VS Code integration tests
- Both tiers CI-ready

---

## Error Handling & Edge Cases

### File System
- **File deleted externally** → VS Code handles natively (prompts user)
- **File modified externally** → `onDidChangeTextDocument` fires, re-send to webview if not self-edit (echo guard)
- **`assets/` creation fails** → `showErrorMessage()`, fall back to URL-only image insertion

### Webview Lifecycle
- **Disposed and restored** → `resolveCustomTextEditor` re-called, re-read document, re-init
- **Multiple editors on same file** → echo guard is per-webview, not per-document

### Content
- **Empty file** → Tiptap renders empty paragraph natively
- **Huge file (>100K chars)** → No special handling for MVP; Tiptap is performant to this range
- **Frontmatter detection** → Only first `---...---` block at file position 0

### Save Behavior
- **Debounce 300ms** → edits batched, last edit wins
- **Ctrl+S during debounce** → flush immediately (cancel timer, send current content)
- **No-op saves** → skip `WorkspaceEdit` if content unchanged

---

## Project File Structure

```
notnotepad/
├── package.json
├── tsconfig.json                  # Base TS config
├── tsconfig.ext.json              # Extension host (Node/CJS)
├── tsconfig.web.json              # Webview (React/ESM)
├── esbuild.js                     # Extension host bundler
├── vite.config.ts                 # Webview bundler (React)
├── .gitignore
├── .vscodeignore
│
├── src/                           # Extension host
│   ├── extension.ts
│   ├── NotNotepadProvider.ts
│   ├── ImageHandler.ts
│   ├── FrontmatterHandler.ts
│   └── shared/
│       └── protocol.ts
│
├── webview/                       # React + Tiptap
│   ├── index.html
│   ├── main.tsx
│   ├── App.tsx
│   ├── components/
│   │   ├── Editor.tsx
│   │   ├── Ribbon.tsx
│   │   ├── TxtBanner.tsx
│   │   ├── LinkPopover.tsx
│   │   ├── TablePicker.tsx
│   │   └── ImageDialog.tsx
│   ├── hooks/
│   │   └── useEditorState.ts
│   ├── styles/
│   │   ├── editor.css
│   │   └── ribbon.css
│   └── lib/
│       └── vscodeApi.ts
│
├── test/
│   ├── unit/
│   │   ├── frontmatter.test.ts
│   │   ├── protocol.test.ts
│   │   ├── markdown-roundtrip.test.ts
│   │   └── imageHandler.test.ts
│   ├── integration/
│   │   ├── extension.test.ts
│   │   ├── editor.test.ts
│   │   └── theme.test.ts
│   └── fixtures/
│       ├── sample.md
│       ├── frontmatter.md
│       ├── empty.md
│       ├── sample.txt
│       └── empty.txt
│
├── code_references/               # DO NOT MODIFY
│   ├── tiptap/
│   └── tiptap-docs/
│
└── media/
    └── icon.png
```

---

## Build & Publish

```bash
npm run build:ext      # esbuild src/ → dist/extension.js
npm run build:web      # vite build webview/ → dist/webview/
npm run build          # both
npm run watch          # both in watch mode
npm test               # vitest (unit)
npm run test:integration  # @vscode/test-electron
vsce package           # → notnotepad-0.1.0.vsix
vsce publish           # → VS Code Marketplace
```
