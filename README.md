# NotNotepad

A rich, modern editor for Markdown and plain text files inside Visual Studio Code — powered by [Tiptap](https://tiptap.dev/).

NotNotepad replaces the default text editor with a full-featured rich editing experience, complete with a toolbar, formatting shortcuts, and Markdown round-trip fidelity.

![NotNotepad Editor](https://raw.githubusercontent.com/placeholder/notnotepad/main/media/screenshot.png)

## Features

### Rich Editing Toolbar
A comprehensive toolbar with all formatting options — bold, italic, underline, strikethrough, headings, lists, alignment, and more. The toolbar adapts to your window width, automatically wrapping when space is limited.

### Markdown Round-Trip
Edit `.md` files visually. Your Markdown is preserved faithfully — what you write is what gets saved. YAML frontmatter is automatically detected and preserved untouched.

### Syntax-Highlighted Code Blocks
Code blocks render with full syntax highlighting for 30+ languages including JavaScript, TypeScript, Python, CSS, HTML, and more.

### Mathematics (LaTeX)
Write inline math with `$E = mc^2$` or display math with `$$...$$`. Powered by KaTeX for beautiful mathematical typesetting.

### Split View
Toggle between Rich Editor, Source View, or Split View to see your formatted content alongside the raw Markdown source.

### @ File Browser
Type `@` in the editor to browse local image files and insert them with relative paths. Navigate directories inline without leaving the editor.

### Slash Commands
Type `/` on any line to access quick-insert commands — headings, lists, tables, code blocks, dividers, and more.

### Find & Replace
Full find and replace with case sensitivity toggle, match counting, and replace all. Access with `Ctrl+F` / `Ctrl+H`.

### Bubble Toolbar
Select any text to see a floating formatting toolbar — quick access to bold, italic, underline, strikethrough, code, and links.

### Task Lists
Create checkbox lists with `- [ ]` syntax or via the toolbar. Check items off directly in the editor.

### Emoji Picker
Insert emojis from a categorized picker — smileys, hands, nature, objects, and symbols.

### Typography
Smart quotes, en-dashes, em-dashes, and ellipsis are auto-converted as you type.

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
| `Ctrl+F` | Find |
| `Ctrl+H` | Find & Replace |
| `Ctrl+=` | Zoom in |
| `Ctrl+-` | Zoom out |
| `Ctrl+0` | Reset zoom |
| `Tab` | Indent list item |
| `Shift+Tab` | Outdent list item |
| `/` | Slash commands (on empty line) |
| `@` | File browser (for images) |

## Commands

| Command | Description |
|---|---|
| `NotNotepad: Open with Default Editor` | Switch back to VS Code's built-in text editor |

## Supported File Types

- `.md` — Markdown files (rich editing with Markdown round-trip)
- `.txt` — Plain text files (visual formatting only)

## Requirements

- VS Code 1.85.0 or later

## Known Limitations

- Undo/Redo uses Tiptap's built-in history, not VS Code's undo stack
- External images referenced by URL require network access
- Very large files (>100KB) may experience slower performance
- The `@` file browser only shows image files (png, jpg, gif, svg, webp)

## License

MIT
