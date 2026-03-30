# NotNotepad — Development Guide

## Project Overview

A VS Code extension that replaces the default text editor for `.md`, `.mdx`, `.markdown`, `.mdown`, `.mkd`, and `.txt` files with a rich Tiptap-powered editing experience.

## Architecture

**Dual-process model:**
- **Extension Host** (`src/`) — Node.js process handling file I/O, VS Code API integration, keyboard forwarding, and settings
- **Webview** (`webview/`) — React 18 + Tiptap v3 app rendering the rich editor, toolbar, and all UI

**Communication:** Typed `postMessage` protocol defined in `src/shared/protocol.ts`. Both sides validate messages with runtime type guards (`isExtensionMessage`, `isWebviewMessage`).

## Build

```bash
npm run build          # Build both extension + webview
npm run build:ext      # esbuild: src/ → dist/extension.js
npm run build:web      # Vite: webview/ → dist/webview/
npm run build:prod     # Production build with minification
npm run watch          # Watch mode (both)
npm test               # Vitest unit tests
npm run test:integration  # VS Code integration tests
```

## Key Patterns

### Stale Closure Prevention
React hooks that reference changing values inside callbacks created once by `useEditor` use refs:
```typescript
const fileTypeRef = useRef(fileType);
useEffect(() => { fileTypeRef.current = fileType; }, [fileType]);
// Use fileTypeRef.current inside onUpdate, not fileType
```
This pattern is used in both `App.tsx` and `Editor.tsx`. Do not remove the refs or move values into dependency arrays of `useEditor` callbacks.

### Echo Loop Prevention
The extension host uses a per-document `skipUpdateCount` Map to prevent edits from echoing back. The counter is incremented before `applyEdit()` and decremented in `onDidChangeTextDocument`. If `applyEdit` fails, the counter is rolled back.

### Debounce with Flush
Editor changes are debounced at 300ms. The debounce timer is **flushed** (not just cleared) on:
- Component unmount (prevents data loss on tab close)
- Ctrl+S (immediate save)
- View mode switch (ensures content is synced)

### Single Editor Instance
The Tiptap `<Editor>` component is always mounted (using `display: none` when hidden). Never conditionally render it — unmounting destroys the Tiptap instance, losing undo history.

### Keyboard Shortcut Forwarding
VS Code intercepts keyboard shortcuts before they reach the webview. We register keybinding overrides in `package.json` with `when: "activeCustomEditorId == 'notnotepad.editor'"` that forward commands to the webview via `postMessage({ type: 'keyboard', command })`.

### Image Path Resolution
Images use relative paths in the data model (for clean markdown serialization) but are displayed via webview URIs. The `ImageNodeView` resolves `./path` to `vscode-webview-resource://...` using a `baseUri` sent in the `init` message.

## File Structure

```
src/                          # Extension host (Node.js, esbuild)
  extension.ts                # activate(), command registration, keyboard forwarding
  NotNotepadProvider.ts       # CustomTextEditorProvider — the core
  FrontmatterHandler.ts       # Extract/restore YAML frontmatter
  ImageHandler.ts             # Path utilities for image management
  shared/protocol.ts          # Typed message protocol (shared with webview)

webview/                      # Webview (React, Vite)
  App.tsx                     # Root component, state management, view mode
  main.tsx                    # React mount + error boundary
  components/
    editor/                   # Core editor + overlays
      Editor.tsx              # Tiptap editor setup with all extensions
      BubbleToolbar.tsx       # Floating toolbar on text selection
      ContextMenu.tsx         # Right-click context menu
      FindReplaceBar.tsx      # Ctrl+F find and replace
      TableToolbar.tsx        # Table editing (add/remove rows/cols)
    ribbon/                   # Toolbar + popovers
      Ribbon.tsx              # Toolbar with SVG icons
      LinkPopover.tsx         # Link URL input
      TablePicker.tsx         # Grid picker for table dimensions
      ImageDialog.tsx         # Image insertion (URL or file picker)
      EmojiPicker.tsx         # Categorized emoji grid
    panels/                   # Side panels and bars
      StatusBar.tsx           # Word/character count + zoom
      TxtBanner.tsx           # Plain text mode indicator
      OutlinePanel.tsx        # Document heading outline sidebar
      SourceEditor.tsx        # Raw markdown textarea
    suggestions/              # @ and / autocomplete (co-located)
      fileBrowserExtension.ts # @ trigger via Suggestion plugin
      fileBrowserSuggestion.ts# Suggestion config + tippy rendering
      FileBrowserPopup.tsx    # @ file browser autocomplete popup
      slashCommandExtension.ts# / trigger via Suggestion plugin
      slashCommandSuggestion.ts# Suggestion config + tippy rendering
      SlashCommandPopup.tsx   # / command autocomplete popup
  extensions/                 # Tiptap node views only
    imageNodeView.tsx         # Custom image renderer with resize + baseUri
    codeBlockNodeView.tsx     # Language picker + Mermaid rendering
  hooks/
    useEditorState.ts         # Reactive editor state for ribbon buttons
  lib/
    vscodeApi.ts              # acquireVsCodeApi() singleton
    textToHtml.ts             # Plain text → HTML paragraphs
    validateImagePath.ts      # URL/path validation with block list
  styles/
    editor.css                # Editor, bubble menu, find bar, outline, etc.
    ribbon.css                # Toolbar, popovers, emoji picker

test/
  unit/                       # Vitest
  integration/                # @vscode/test-electron
  fixtures/                   # Sample .md and .txt files
```

## Tiptap Extensions Loaded

StarterKit (Bold, Italic, Strike, Code, Heading, Lists, Blockquote, HorizontalRule, History, CodeBlock, Paragraph), CodeBlockLowlight, Underline, Superscript, Subscript, Highlight, Link, Table + TableRow + TableCell + TableHeader, TextAlign, Image (custom NodeView), CharacterCount, Typography, Placeholder, TaskList + TaskItem, TextStyle, Color, Mathematics, InvisibleCharacters, Markdown, FileBrowser (@ suggestion), SlashCommand (/ suggestion)

## Important: Suggestion Plugin Conflicts

Both `FileBrowserExtension` and `SlashCommandExtension` use `@tiptap/suggestion`. Each MUST have a unique `PluginKey` to prevent conflicts:
- `fileBrowserSuggestion` → `PluginKey('fileBrowserSuggestion')`
- `slashCommandSuggestion` → `PluginKey('slashCommandSuggestion')`

## Extension Settings

Defined in `package.json` under `contributes.configuration`. Read via `vscode.workspace.getConfiguration('notnotepad')` in the provider. Sent to webview via `settings` message on init and on configuration change.

## Testing

- `npm test` runs Vitest unit tests (59 tests across 6 files)
- Tests cover: protocol guards, FrontmatterHandler, ImageHandler, textToHtml, validateImagePath, markdown fixtures
- Integration tests use `@vscode/test-electron` for extension activation and document opening

## Common Pitfalls

1. **Adding new Tiptap extensions** — May crash the editor silently. Always test by enabling one at a time. Check for missing peer dependencies.
2. **Webview asset paths** — Vite outputs to `dist/webview/assets/index.js` and `index.css`. The provider references these exact names.
3. **CSS class names** — Tiptap v3 uses lowercase-hyphenated class names (e.g., `tiptap-invisible-character`), not PascalCase.
4. **`baseExtensions` at module scope** — Extension instances are shared. If ever supporting multiple editors in the same webview, move to a factory function.
5. **`document.execCommand`** — Used for copy/cut/paste in the keyboard handler. Deprecated but still the only way to trigger clipboard operations from JS in a webview.
