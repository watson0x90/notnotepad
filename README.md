# NotNotepad

A rich, modern editor for Markdown and plain text files inside Visual Studio Code — powered by [Tiptap](https://tiptap.dev/).

NotNotepad replaces the default text editor with a full-featured rich editing experience, complete with a toolbar, formatting shortcuts, and Markdown round-trip fidelity.

## Features

### Rich Editing Toolbar
A comprehensive toolbar with all formatting options — bold, italic, underline, strikethrough, headings, lists, alignment, text color, and more. The toolbar adapts to your window width, automatically wrapping when space is limited.

### Markdown Round-Trip
Edit `.md` files visually. Your Markdown is preserved faithfully — what you write is what gets saved. YAML frontmatter is automatically detected and preserved untouched.

### Syntax-Highlighted Code Blocks
Code blocks render with full syntax highlighting for 30+ languages including JavaScript, TypeScript, Python, CSS, HTML, and more.

### Mathematics (LaTeX)
Write inline math with `$E = mc^2$` or display math with `$$...$$`. Powered by KaTeX for beautiful mathematical typesetting.

### Split View
Toggle between Rich Editor, Source View, or Split View to see your formatted content alongside the raw Markdown source. Use the view toggle buttons at the right end of the toolbar.

### @ File Browser
Type `@` in the editor to browse local image files and insert them with relative paths. Navigate directories inline without leaving the editor.

### Slash Commands
Type `/` on any line to access quick-insert commands — headings, lists, tables, code blocks, dividers, math blocks, and more. Filter by typing to narrow results.

### Find & Replace
Full find and replace with case sensitivity toggle, match counting, and replace all. Access with `Ctrl+F` / `Ctrl+H`.

### Bubble Toolbar
Select any text to see a floating formatting toolbar — quick access to bold, italic, underline, strikethrough, code, and links with an inline URL input.

### Task Lists
Create checkbox lists with `- [ ]` syntax or via the toolbar. Check items off directly in the editor. Supports nested task lists.

### Emoji Picker
Insert emojis from a categorized picker with 5 categories — Smileys, Hands, Nature, Objects, and Symbols.

### Text Color
Change text color using the color picker in the toolbar. Colors are applied as inline styles.

### Typography
Smart quotes, en-dashes, em-dashes, and ellipsis are auto-converted as you type.

### Right-Click Context Menu
Full context menu with Cut, Copy, Paste, Select All, and formatting options (Bold, Italic, Underline, Strikethrough, Insert Link).

### Font Size Zoom
Zoom in/out with `Ctrl+=` / `Ctrl+-` and reset with `Ctrl+0`. The current zoom level is shown in the status bar.

### Invisible Characters
Toggle visibility of whitespace and line break markers with the ¶ button in the toolbar.

### Plain Text Mode
Open `.txt` files with the full toolbar available for visual formatting. A banner reminds you that formatting is visual-only and won't be saved to the file.

### Theme Integration
Automatically adapts to your VS Code theme — light, dark, or high contrast. No configuration needed.

### Word Count
Live word and character count in the status bar at the bottom of the editor.

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl+B` | Bold |
| `Ctrl+I` | Italic |
| `Ctrl+U` | Underline |
| `Ctrl+E` | Inline code |
| `Ctrl+Shift+X` | Strikethrough |
| `Ctrl+Z` | Undo |
| `Ctrl+Shift+Z` / `Ctrl+Y` | Redo |
| `Ctrl+A` | Select all |
| `Ctrl+C` / `Ctrl+X` / `Ctrl+V` | Copy / Cut / Paste |
| `Ctrl+F` | Find |
| `Ctrl+H` | Find & Replace |
| `Ctrl+=` | Zoom in |
| `Ctrl+-` | Zoom out |
| `Ctrl+0` | Reset zoom |
| `Tab` | Indent list item |
| `Shift+Tab` | Outdent list item |
| `/` | Slash commands |
| `@` | File browser (images) |

## Commands

| Command | Description |
|---|---|
| `NotNotepad: Open with Default Editor` | Switch back to VS Code's built-in text editor |

> **Tip:** To open a file with the default editor instead of NotNotepad, right-click the file tab and choose "Reopen Editor With..." → "Text Editor".

## Supported File Types

| Extension | Mode | Description |
|---|---|---|
| `.md` | Markdown | Rich editing with full Markdown round-trip |
| `.mdx` | Markdown | MDX files (Markdown + JSX) |
| `.markdown` | Markdown | Alternative Markdown extension |
| `.mdown` | Markdown | Alternative Markdown extension |
| `.mkd` | Markdown | Alternative Markdown extension |
| `.txt` | Plain Text | Visual formatting only (not saved) |

## Installation

### From VS Code Marketplace
1. Open VS Code
2. Go to Extensions (`Ctrl+Shift+X`)
3. Search for "NotNotepad"
4. Click Install

### From VSIX
1. Download the `.vsix` file from the releases page
2. In VS Code, open the Command Palette (`Ctrl+Shift+P`)
3. Run "Extensions: Install from VSIX..."
4. Select the downloaded file

### From Source
```bash
git clone https://github.com/watson0x90/notnotepad.git
cd notnotepad
npm install
npm run build
# Press F5 in VS Code to launch the Extension Development Host
```

## Requirements

- VS Code 1.85.0 or later

## Known Limitations

- Undo/Redo uses Tiptap's built-in history, not VS Code's undo stack
- External images referenced by URL require network access
- Very large files (>100KB) may experience slower performance
- The `@` file browser only shows image files (png, jpg, jpeg, gif, svg, webp)
- Raw HTML in Markdown files is stripped during editing (Markdown-only output)
- Table column alignment syntax (`:---:`) may not be preserved through editing

## Acknowledgments

NotNotepad is built on the shoulders of outstanding open-source projects:

- **[Tiptap](https://tiptap.dev/)** — The headless rich text editor framework at the heart of NotNotepad
- **[ProseMirror](https://prosemirror.net/)** by Marijn Haverbeke — The editing engine powering Tiptap
- **[React](https://reactjs.org/)** by Meta — UI component framework
- **[KaTeX](https://katex.org/)** by Khan Academy — Fast, beautiful math typesetting
- **[Mermaid](https://mermaid.js.org/)** by Knut Sveidqvist — Diagramming and charting
- **[lowlight](https://github.com/wooorm/lowlight)** by Titus Wormer — Syntax highlighting (via [highlight.js](https://highlightjs.org/))
- **[tippy.js](https://atomiks.github.io/tippyjs/)** by atomiks — Tooltip and popup positioning
- **[Vite](https://vite.dev/)** by Evan You — Webview bundling
- **[esbuild](https://esbuild.github.io/)** by Evan Wallace — Extension host bundling

For a complete list of dependencies and their licenses, see [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

## License

MIT — see [LICENSE](LICENSE) for details.
