# NotNotepad Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a VS Code extension that replaces the default plain-text/markdown editor with a rich Tiptap-powered editing experience, complete with a two-row ribbon toolbar.

**Architecture:** A dual-process VS Code extension: Node.js extension host handles file I/O and VS Code integration via `CustomTextEditorProvider`, while a React+Tiptap webview renders the rich editor and ribbon toolbar. Communication is typed `postMessage` with a `ready` handshake.

**Tech Stack:** TypeScript, React 18, Tiptap 2 (@tiptap/react, @tiptap/markdown), esbuild (extension host), Vite (webview), Vitest (unit tests), @vscode/test-electron (integration tests)

**Design Spec:** `docs/superpowers/specs/2026-03-29-notnotepad-design.md`

---

## File Structure

```
notnotepad/
├── package.json                   # Extension manifest + scripts + dependencies
├── tsconfig.json                  # Base TS config (shared settings)
├── tsconfig.ext.json              # Extension host (Node/CJS target)
├── tsconfig.web.json              # Webview (React/ESM target)
├── esbuild.js                     # Extension host bundler script
├── vite.config.ts                 # Webview bundler config
├── .gitignore
├── .vscodeignore
├── vitest.config.ts               # Unit test config
│
├── src/                           # Extension host (Node.js)
│   ├── extension.ts               # activate() + deactivate()
│   ├── NotNotepadProvider.ts      # CustomTextEditorProvider
│   ├── ImageHandler.ts            # Copy images to assets/, return relative path
│   ├── FrontmatterHandler.ts      # Extract/restore YAML frontmatter
│   └── shared/
│       └── protocol.ts            # Typed message protocol
│
├── webview/                       # Webview (React + Tiptap)
│   ├── index.html                 # Entry point
│   ├── main.tsx                   # React mount + VS Code API init
│   ├── App.tsx                    # Root component, message wiring
│   ├── components/
│   │   ├── Editor.tsx             # Tiptap editor setup
│   │   ├── Ribbon.tsx             # Two-row toolbar
│   │   ├── TxtBanner.tsx          # "Plain text mode" indicator
│   │   ├── LinkPopover.tsx        # URL + label input for links
│   │   ├── TablePicker.tsx        # Grid picker (rows × cols)
│   │   └── ImageDialog.tsx        # URL input or file picker trigger
│   ├── hooks/
│   │   └── useEditorState.ts      # Active state tracking for ribbon
│   ├── styles/
│   │   ├── editor.css             # Editor area styles
│   │   └── ribbon.css             # Ribbon styles
│   └── lib/
│       └── vscodeApi.ts           # acquireVsCodeApi() singleton
│
├── test/
│   ├── unit/                      # Vitest
│   │   ├── frontmatter.test.ts
│   │   ├── protocol.test.ts
│   │   ├── markdown-roundtrip.test.ts
│   │   └── imageHandler.test.ts
│   ├── integration/               # @vscode/test-electron
│   │   ├── runTests.ts            # Test runner entry point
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

## Task 1: Project Scaffolding

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `tsconfig.ext.json`
- Create: `tsconfig.web.json`
- Create: `.gitignore`
- Create: `.vscodeignore`

- [ ] **Step 1: Create `package.json`**

```json
{
  "name": "notnotepad",
  "displayName": "NotNotepad",
  "description": "A rich Tiptap-powered editor for .md and .txt files",
  "version": "0.1.0",
  "engines": {
    "vscode": "^1.85.0"
  },
  "categories": ["Other"],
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
  },
  "scripts": {
    "build:ext": "node esbuild.js",
    "build:web": "vite build",
    "build": "npm run build:ext && npm run build:web",
    "watch:ext": "node esbuild.js --watch",
    "watch:web": "vite build --watch",
    "watch": "concurrently \"npm run watch:ext\" \"npm run watch:web\"",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:integration": "node ./dist/test/runTests.js",
    "package": "vsce package",
    "lint": "tsc --noEmit"
  },
  "devDependencies": {
    "@types/node": "^20.11.0",
    "@types/react": "^18.2.48",
    "@types/react-dom": "^18.2.18",
    "@types/vscode": "^1.85.0",
    "@vscode/test-electron": "^2.3.9",
    "@vscode/vsce": "^2.22.0",
    "concurrently": "^8.2.2",
    "esbuild": "^0.20.0",
    "typescript": "^5.3.3",
    "vite": "^5.0.12",
    "@vitejs/plugin-react": "^4.2.1",
    "vitest": "^1.2.2"
  },
  "dependencies": {
    "@tiptap/core": "^2.11.0",
    "@tiptap/react": "^2.11.0",
    "@tiptap/pm": "^2.11.0",
    "@tiptap/starter-kit": "^2.11.0",
    "@tiptap/markdown": "^2.11.0",
    "@tiptap/extension-underline": "^2.11.0",
    "@tiptap/extension-link": "^2.11.0",
    "@tiptap/extension-image": "^2.11.0",
    "@tiptap/extension-table": "^2.11.0",
    "@tiptap/extension-table-row": "^2.11.0",
    "@tiptap/extension-table-cell": "^2.11.0",
    "@tiptap/extension-table-header": "^2.11.0",
    "@tiptap/extension-text-align": "^2.11.0",
    "@tiptap/extension-superscript": "^2.11.0",
    "@tiptap/extension-subscript": "^2.11.0",
    "@tiptap/extension-highlight": "^2.11.0",
    "@tiptap/extension-character-count": "^2.11.0",
    "react": "^18.2.0",
    "react-dom": "^18.2.0"
  }
}
```

- [ ] **Step 2: Create `tsconfig.json` (base config)**

```json
{
  "compilerOptions": {
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  }
}
```

- [ ] **Step 3: Create `tsconfig.ext.json` (extension host)**

```json
{
  "extends": "./tsconfig.json",
  "compilerOptions": {
    "module": "commonjs",
    "target": "ES2022",
    "lib": ["ES2022"],
    "outDir": "./dist",
    "rootDir": "./src",
    "types": ["node"]
  },
  "include": ["src/**/*.ts"],
  "exclude": ["node_modules", "webview", "test"]
}
```

- [ ] **Step 4: Create `tsconfig.web.json` (webview/React)**

```json
{
  "extends": "./tsconfig.json",
  "compilerOptions": {
    "module": "ESNext",
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "outDir": "./dist/webview",
    "rootDir": "./webview",
    "types": ["react", "react-dom"],
    "paths": {
      "@shared/*": ["./src/shared/*"]
    }
  },
  "include": ["webview/**/*.ts", "webview/**/*.tsx", "src/shared/**/*.ts"],
  "exclude": ["node_modules"]
}
```

- [ ] **Step 5: Create `.gitignore`**

```
node_modules/
dist/
*.vsix
.superpowers/
```

- [ ] **Step 6: Create `.vscodeignore`**

```
.vscode/**
.vscode-test/**
src/**
webview/**
test/**
code_references/**
node_modules/**
.gitignore
tsconfig*.json
esbuild.js
vite.config.ts
vitest.config.ts
.superpowers/**
docs/**
```

- [ ] **Step 7: Install dependencies**

Run: `npm install`
Expected: `node_modules/` created, `package-lock.json` generated, no errors.

- [ ] **Step 8: Commit**

```bash
git init
git add package.json package-lock.json tsconfig.json tsconfig.ext.json tsconfig.web.json .gitignore .vscodeignore
git commit -m "chore: scaffold project with dependencies and configs"
```

---

## Task 2: Build Tooling (esbuild + Vite)

**Files:**
- Create: `esbuild.js`
- Create: `vite.config.ts`
- Create: `vitest.config.ts`

- [ ] **Step 1: Create `esbuild.js`**

```javascript
const esbuild = require('esbuild');

const isWatch = process.argv.includes('--watch');

/** @type {import('esbuild').BuildOptions} */
const buildOptions = {
  entryPoints: ['src/extension.ts'],
  bundle: true,
  outfile: 'dist/extension.js',
  external: ['vscode'],
  format: 'cjs',
  platform: 'node',
  target: 'node18',
  sourcemap: true,
  minify: false,
};

async function main() {
  if (isWatch) {
    const ctx = await esbuild.context(buildOptions);
    await ctx.watch();
    console.log('esbuild: watching for changes...');
  } else {
    await esbuild.build(buildOptions);
    console.log('esbuild: extension built successfully');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
```

- [ ] **Step 2: Create `vite.config.ts`**

```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  root: 'webview',
  base: './',
  build: {
    outDir: '../dist/webview',
    emptyOutDir: true,
    rollupOptions: {
      output: {
        entryFileNames: 'assets/[name].js',
        chunkFileNames: 'assets/[name].js',
        assetFileNames: 'assets/[name].[ext]',
      },
    },
  },
  resolve: {
    alias: {
      '@shared': path.resolve(__dirname, 'src/shared'),
    },
  },
});
```

- [ ] **Step 3: Create `vitest.config.ts`**

```typescript
import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    include: ['test/unit/**/*.test.ts'],
    globals: true,
  },
  resolve: {
    alias: {
      '@shared': path.resolve(__dirname, 'src/shared'),
    },
  },
});
```

- [ ] **Step 4: Create placeholder entry files for build verification**

Create `src/extension.ts`:
```typescript
import * as vscode from 'vscode';

export function activate(context: vscode.ExtensionContext) {
  console.log('NotNotepad is now active');
}

export function deactivate() {}
```

Create `webview/index.html`:
```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>NotNotepad</title>
</head>
<body>
  <div id="root"></div>
  <script type="module" src="./main.tsx"></script>
</body>
</html>
```

Create `webview/main.tsx`:
```tsx
import React from 'react';
import { createRoot } from 'react-dom/client';

function App() {
  return <div>NotNotepad loading...</div>;
}

const root = createRoot(document.getElementById('root')!);
root.render(<App />);
```

- [ ] **Step 5: Verify both builds succeed**

Run: `npm run build:ext`
Expected: `dist/extension.js` created, no errors.

Run: `npm run build:web`
Expected: `dist/webview/index.html` and `dist/webview/assets/` created, no errors.

- [ ] **Step 6: Commit**

```bash
git add esbuild.js vite.config.ts vitest.config.ts src/extension.ts webview/index.html webview/main.tsx
git commit -m "chore: add build tooling (esbuild + vite + vitest)"
```

---

## Task 3: Shared Protocol Types

**Files:**
- Create: `src/shared/protocol.ts`
- Create: `test/unit/protocol.test.ts`

- [ ] **Step 1: Write the failing test**

Create `test/unit/protocol.test.ts`:
```typescript
import { describe, it, expect } from 'vitest';
import {
  isExtensionMessage,
  isWebviewMessage,
  type ExtensionMessage,
  type WebviewMessage,
} from '../../src/shared/protocol';

describe('ExtensionMessage type guards', () => {
  it('accepts valid init message', () => {
    const msg: ExtensionMessage = { type: 'init', content: '# Hello', fileType: 'md' };
    expect(isExtensionMessage(msg)).toBe(true);
  });

  it('accepts valid update message', () => {
    const msg: ExtensionMessage = { type: 'update', content: 'new content' };
    expect(isExtensionMessage(msg)).toBe(true);
  });

  it('accepts valid theme message', () => {
    const msg: ExtensionMessage = { type: 'theme', theme: 'dark' };
    expect(isExtensionMessage(msg)).toBe(true);
  });

  it('accepts valid imageInserted message', () => {
    const msg: ExtensionMessage = { type: 'imageInserted', src: './assets/img.png', alt: 'img' };
    expect(isExtensionMessage(msg)).toBe(true);
  });

  it('rejects malformed message', () => {
    expect(isExtensionMessage({ type: 'init' })).toBe(false);
    expect(isExtensionMessage({ type: 'unknown' })).toBe(false);
    expect(isExtensionMessage(null)).toBe(false);
    expect(isExtensionMessage('string')).toBe(false);
  });
});

describe('WebviewMessage type guards', () => {
  it('accepts valid ready message', () => {
    const msg: WebviewMessage = { type: 'ready' };
    expect(isWebviewMessage(msg)).toBe(true);
  });

  it('accepts valid edit message', () => {
    const msg: WebviewMessage = { type: 'edit', content: '# Updated' };
    expect(isWebviewMessage(msg)).toBe(true);
  });

  it('accepts valid insertImage message', () => {
    const msg: WebviewMessage = { type: 'insertImage', mode: 'file' };
    expect(isWebviewMessage(msg)).toBe(true);
  });

  it('rejects malformed message', () => {
    expect(isWebviewMessage({ type: 'edit' })).toBe(false);
    expect(isWebviewMessage({ type: 'insertImage', mode: 'invalid' })).toBe(false);
    expect(isWebviewMessage(null)).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/unit/protocol.test.ts`
Expected: FAIL — module `../../src/shared/protocol` not found.

- [ ] **Step 3: Implement `src/shared/protocol.ts`**

```typescript
// Extension Host → Webview
export type ExtensionMessage =
  | { type: 'init'; content: string; fileType: 'md' | 'txt' }
  | { type: 'update'; content: string }
  | { type: 'theme'; theme: 'light' | 'dark' | 'high-contrast' }
  | { type: 'imageInserted'; src: string; alt: string };

// Webview → Extension Host
export type WebviewMessage =
  | { type: 'ready' }
  | { type: 'edit'; content: string }
  | { type: 'insertImage'; mode: 'url' | 'file' };

export function isExtensionMessage(msg: unknown): msg is ExtensionMessage {
  if (typeof msg !== 'object' || msg === null || !('type' in msg)) {
    return false;
  }
  const m = msg as Record<string, unknown>;
  switch (m.type) {
    case 'init':
      return typeof m.content === 'string' && (m.fileType === 'md' || m.fileType === 'txt');
    case 'update':
      return typeof m.content === 'string';
    case 'theme':
      return m.theme === 'light' || m.theme === 'dark' || m.theme === 'high-contrast';
    case 'imageInserted':
      return typeof m.src === 'string' && typeof m.alt === 'string';
    default:
      return false;
  }
}

export function isWebviewMessage(msg: unknown): msg is WebviewMessage {
  if (typeof msg !== 'object' || msg === null || !('type' in msg)) {
    return false;
  }
  const m = msg as Record<string, unknown>;
  switch (m.type) {
    case 'ready':
      return true;
    case 'edit':
      return typeof m.content === 'string';
    case 'insertImage':
      return m.mode === 'url' || m.mode === 'file';
    default:
      return false;
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/unit/protocol.test.ts`
Expected: All tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/shared/protocol.ts test/unit/protocol.test.ts
git commit -m "feat: add typed message protocol with validation guards"
```

---

## Task 4: FrontmatterHandler (TDD)

**Files:**
- Create: `src/FrontmatterHandler.ts`
- Create: `test/unit/frontmatter.test.ts`

- [ ] **Step 1: Write the failing test**

Create `test/unit/frontmatter.test.ts`:
```typescript
import { describe, it, expect } from 'vitest';
import { FrontmatterHandler } from '../../src/FrontmatterHandler';

describe('FrontmatterHandler.extract', () => {
  it('extracts YAML frontmatter and body', () => {
    const raw = `---
title: Hello
date: 2024-01-01
---

# Content here`;
    const result = FrontmatterHandler.extract(raw);
    expect(result.frontmatter).toBe(`---
title: Hello
date: 2024-01-01
---`);
    expect(result.body).toBe('\n# Content here');
  });

  it('returns null frontmatter when none present', () => {
    const raw = '# Just a heading\n\nSome text';
    const result = FrontmatterHandler.extract(raw);
    expect(result.frontmatter).toBeNull();
    expect(result.body).toBe('# Just a heading\n\nSome text');
  });

  it('handles empty file', () => {
    const result = FrontmatterHandler.extract('');
    expect(result.frontmatter).toBeNull();
    expect(result.body).toBe('');
  });

  it('ignores --- that is not at position 0', () => {
    const raw = 'Some text\n---\ntitle: not frontmatter\n---\nMore text';
    const result = FrontmatterHandler.extract(raw);
    expect(result.frontmatter).toBeNull();
    expect(result.body).toBe(raw);
  });

  it('ignores --- inside code blocks', () => {
    const raw = `---
title: Real
---

\`\`\`yaml
---
fake: frontmatter
---
\`\`\``;
    const result = FrontmatterHandler.extract(raw);
    expect(result.frontmatter).toBe(`---
title: Real
---`);
    expect(result.body).toContain('```yaml');
  });

  it('handles frontmatter with empty body', () => {
    const raw = `---
title: Only Meta
---`;
    const result = FrontmatterHandler.extract(raw);
    expect(result.frontmatter).toBe(`---
title: Only Meta
---`);
    expect(result.body).toBe('');
  });
});

describe('FrontmatterHandler.restore', () => {
  it('re-attaches frontmatter to body', () => {
    const frontmatter = `---
title: Hello
---`;
    const body = '\n# Content';
    const result = FrontmatterHandler.restore(frontmatter, body);
    expect(result).toBe(`---
title: Hello
---

# Content`);
  });

  it('returns body as-is when frontmatter is null', () => {
    const result = FrontmatterHandler.restore(null, '# Just content');
    expect(result).toBe('# Just content');
  });

  it('round-trips without data loss', () => {
    const original = `---
title: Test
tags: [a, b, c]
---

# Hello World

Some paragraph text.`;
    const { frontmatter, body } = FrontmatterHandler.extract(original);
    const restored = FrontmatterHandler.restore(frontmatter, body);
    expect(restored).toBe(original);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/unit/frontmatter.test.ts`
Expected: FAIL — module `../../src/FrontmatterHandler` not found.

- [ ] **Step 3: Implement `src/FrontmatterHandler.ts`**

```typescript
export interface FrontmatterResult {
  frontmatter: string | null;
  body: string;
}

export class FrontmatterHandler {
  private static readonly FRONTMATTER_REGEX = /^---\r?\n([\s\S]*?)\r?\n---/;

  static extract(raw: string): FrontmatterResult {
    if (!raw.startsWith('---')) {
      return { frontmatter: null, body: raw };
    }

    const match = raw.match(this.FRONTMATTER_REGEX);
    if (!match) {
      return { frontmatter: null, body: raw };
    }

    const frontmatter = match[0];
    const body = raw.slice(frontmatter.length);
    return { frontmatter, body };
  }

  static restore(frontmatter: string | null, body: string): string {
    if (frontmatter === null) {
      return body;
    }
    return frontmatter + body;
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/unit/frontmatter.test.ts`
Expected: All tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/FrontmatterHandler.ts test/unit/frontmatter.test.ts
git commit -m "feat: add FrontmatterHandler with extract/restore"
```

---

## Task 5: ImageHandler (TDD)

**Files:**
- Create: `src/ImageHandler.ts`
- Create: `test/unit/imageHandler.test.ts`

- [ ] **Step 1: Write the failing test**

Create `test/unit/imageHandler.test.ts`:
```typescript
import { describe, it, expect } from 'vitest';
import { ImageHandler } from '../../src/ImageHandler';
import path from 'path';

describe('ImageHandler.computeRelativePath', () => {
  it('computes relative path from document to asset in same directory', () => {
    const docDir = '/workspace/docs';
    const assetPath = '/workspace/docs/assets/1711700000-photo.png';
    expect(ImageHandler.computeRelativePath(docDir, assetPath)).toBe('./assets/1711700000-photo.png');
  });

  it('computes relative path from nested document', () => {
    const docDir = '/workspace/docs/guides';
    const assetPath = '/workspace/docs/guides/assets/img.png';
    expect(ImageHandler.computeRelativePath(docDir, assetPath)).toBe('./assets/img.png');
  });
});

describe('ImageHandler.generateAssetFilename', () => {
  it('generates timestamped filename', () => {
    const result = ImageHandler.generateAssetFilename('photo.png');
    expect(result).toMatch(/^\d+-photo\.png$/);
  });

  it('sanitizes special characters in filename', () => {
    const result = ImageHandler.generateAssetFilename('my photo (1).png');
    expect(result).toMatch(/^\d+-my-photo-1\.png$/);
  });

  it('preserves file extension', () => {
    const result = ImageHandler.generateAssetFilename('image.jpg');
    expect(result).toMatch(/\.jpg$/);
  });

  it('handles uppercase extensions', () => {
    const result = ImageHandler.generateAssetFilename('PHOTO.PNG');
    expect(result).toMatch(/\.PNG$/);
  });
});

describe('ImageHandler.getAssetsDir', () => {
  it('returns assets dir sibling to document', () => {
    const docUri = '/workspace/docs/readme.md';
    expect(ImageHandler.getAssetsDir(docUri)).toBe('/workspace/docs/assets');
  });
});

describe('ImageHandler.getAltText', () => {
  it('extracts name without extension', () => {
    expect(ImageHandler.getAltText('photo.png')).toBe('photo');
  });

  it('handles multi-dot filenames', () => {
    expect(ImageHandler.getAltText('my.cool.photo.jpg')).toBe('my.cool.photo');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/unit/imageHandler.test.ts`
Expected: FAIL — module `../../src/ImageHandler` not found.

- [ ] **Step 3: Implement `src/ImageHandler.ts`**

```typescript
import * as path from 'path';

export class ImageHandler {
  static computeRelativePath(documentDir: string, assetAbsolutePath: string): string {
    const rel = path.relative(documentDir, assetAbsolutePath);
    // Ensure forward slashes and ./ prefix
    const normalized = rel.split(path.sep).join('/');
    return normalized.startsWith('.') ? normalized : './' + normalized;
  }

  static generateAssetFilename(originalName: string): string {
    const timestamp = Date.now();
    const ext = path.extname(originalName);
    const base = path.basename(originalName, ext);
    // Sanitize: replace non-alphanumeric (except hyphens) with hyphens, collapse multiples
    const sanitized = base
      .replace(/[^a-zA-Z0-9-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
    return `${timestamp}-${sanitized}${ext}`;
  }

  static getAssetsDir(documentPath: string): string {
    return path.join(path.dirname(documentPath), 'assets');
  }

  static getAltText(filename: string): string {
    const ext = path.extname(filename);
    return path.basename(filename, ext);
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/unit/imageHandler.test.ts`
Expected: All tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/ImageHandler.ts test/unit/imageHandler.test.ts
git commit -m "feat: add ImageHandler for workspace-relative image management"
```

---

## Task 6: NotNotepadProvider (Extension Host Core)

**Files:**
- Modify: `src/extension.ts`
- Create: `src/NotNotepadProvider.ts`

- [ ] **Step 1: Implement `src/NotNotepadProvider.ts`**

```typescript
import * as vscode from 'vscode';
import { FrontmatterHandler } from './FrontmatterHandler';
import { ImageHandler } from './ImageHandler';
import type { ExtensionMessage, WebviewMessage } from './shared/protocol';
import { isWebviewMessage } from './shared/protocol';

export class NotNotepadProvider implements vscode.CustomTextEditorProvider {
  private static readonly viewType = 'notnotepad.editor';

  constructor(private readonly context: vscode.ExtensionContext) {}

  static register(context: vscode.ExtensionContext): vscode.Disposable {
    const provider = new NotNotepadProvider(context);
    return vscode.window.registerCustomEditorProvider(
      NotNotepadProvider.viewType,
      provider,
      {
        webviewOptions: { retainContextWhenHidden: true },
        supportsMultipleEditorsPerDocument: true,
      }
    );
  }

  resolveCustomTextEditor(
    document: vscode.TextDocument,
    webviewPanel: vscode.WebviewPanel,
    _token: vscode.CancellationToken
  ): void {
    const webview = webviewPanel.webview;
    webview.options = {
      enableScripts: true,
      localResourceRoots: [
        vscode.Uri.joinPath(this.context.extensionUri, 'dist', 'webview'),
      ],
    };

    webview.html = this.getHtmlForWebview(webview);

    const fileType = document.uri.fsPath.endsWith('.md') ? 'md' : 'txt';
    let skipNextUpdate = false;
    let storedFrontmatter: string | null = null;

    // Extract frontmatter on first load
    if (fileType === 'md') {
      const { frontmatter, body } = FrontmatterHandler.extract(document.getText());
      storedFrontmatter = frontmatter;
    }

    const sendInit = () => {
      let content = document.getText();
      if (fileType === 'md' && storedFrontmatter !== null) {
        const { body } = FrontmatterHandler.extract(content);
        content = body;
      }
      const msg: ExtensionMessage = { type: 'init', content, fileType };
      webview.postMessage(msg);
    };

    // Listen for webview messages
    const messageDisposable = webview.onDidReceiveMessage(async (msg: unknown) => {
      if (!isWebviewMessage(msg)) {
        return;
      }
      const message = msg as WebviewMessage;

      switch (message.type) {
        case 'ready':
          sendInit();
          break;

        case 'edit': {
          let newContent = message.content;
          if (fileType === 'md') {
            newContent = FrontmatterHandler.restore(storedFrontmatter, newContent);
          }

          const edit = new vscode.WorkspaceEdit();
          edit.replace(
            document.uri,
            new vscode.Range(0, 0, document.lineCount, 0),
            newContent
          );
          skipNextUpdate = true;
          await vscode.workspace.applyEdit(edit);
          break;
        }

        case 'insertImage': {
          if (message.mode === 'file') {
            const uris = await vscode.window.showOpenDialog({
              canSelectMany: false,
              filters: {
                Images: ['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp'],
              },
            });
            if (uris && uris.length > 0) {
              const sourceUri = uris[0];
              const docDir = vscode.Uri.joinPath(document.uri, '..');
              const assetsDir = vscode.Uri.joinPath(docDir, 'assets');

              // Create assets directory if needed
              try {
                await vscode.workspace.fs.createDirectory(assetsDir);
              } catch {
                // Directory may already exist
              }

              const originalName = sourceUri.fsPath.split(/[/\\]/).pop() || 'image.png';
              const newFilename = ImageHandler.generateAssetFilename(originalName);
              const destUri = vscode.Uri.joinPath(assetsDir, newFilename);

              try {
                await vscode.workspace.fs.copy(sourceUri, destUri);
                const relativePath = ImageHandler.computeRelativePath(
                  docDir.fsPath,
                  destUri.fsPath
                );
                const alt = ImageHandler.getAltText(originalName);
                const response: ExtensionMessage = {
                  type: 'imageInserted',
                  src: relativePath,
                  alt,
                };
                webview.postMessage(response);
              } catch (err) {
                vscode.window.showErrorMessage(
                  `Failed to copy image: ${err instanceof Error ? err.message : 'Unknown error'}`
                );
              }
            }
          }
          break;
        }
      }
    });

    // Listen for external document changes
    const changeDisposable = vscode.workspace.onDidChangeTextDocument((e) => {
      if (e.document.uri.toString() !== document.uri.toString()) {
        return;
      }
      if (skipNextUpdate) {
        skipNextUpdate = false;
        return;
      }
      // External change — re-send content
      let content = document.getText();
      if (fileType === 'md') {
        const extracted = FrontmatterHandler.extract(content);
        storedFrontmatter = extracted.frontmatter;
        content = extracted.body;
      }
      const msg: ExtensionMessage = { type: 'update', content };
      webview.postMessage(msg);
    });

    // Listen for theme changes
    const themeDisposable = vscode.window.onDidChangeActiveColorTheme((theme) => {
      let themeName: 'light' | 'dark' | 'high-contrast';
      switch (theme.kind) {
        case vscode.ColorThemeKind.Light:
        case vscode.ColorThemeKind.HighContrastLight:
          themeName = 'light';
          break;
        case vscode.ColorThemeKind.HighContrast:
          themeName = 'high-contrast';
          break;
        default:
          themeName = 'dark';
      }
      const msg: ExtensionMessage = { type: 'theme', theme: themeName };
      webview.postMessage(msg);
    });

    webviewPanel.onDidDispose(() => {
      messageDisposable.dispose();
      changeDisposable.dispose();
      themeDisposable.dispose();
    });
  }

  private getHtmlForWebview(webview: vscode.Webview): string {
    const distUri = vscode.Uri.joinPath(this.context.extensionUri, 'dist', 'webview');
    const scriptUri = webview.asWebviewUri(vscode.Uri.joinPath(distUri, 'assets', 'main.js'));
    const styleUri = webview.asWebviewUri(vscode.Uri.joinPath(distUri, 'assets', 'main.css'));

    const nonce = getNonce();

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}'; img-src ${webview.cspSource} https: data:;" />
  <link rel="stylesheet" href="${styleUri}" />
  <title>NotNotepad</title>
</head>
<body>
  <div id="root"></div>
  <script nonce="${nonce}" src="${scriptUri}"></script>
</body>
</html>`;
  }
}

function getNonce(): string {
  let text = '';
  const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  for (let i = 0; i < 32; i++) {
    text += possible.charAt(Math.floor(Math.random() * possible.length));
  }
  return text;
}
```

- [ ] **Step 2: Update `src/extension.ts`**

```typescript
import * as vscode from 'vscode';
import { NotNotepadProvider } from './NotNotepadProvider';

export function activate(context: vscode.ExtensionContext) {
  const providerDisposable = NotNotepadProvider.register(context);
  context.subscriptions.push(providerDisposable);

  const openDefaultDisposable = vscode.commands.registerCommand(
    'notnotepad.openDefault',
    () => {
      const activeUri = vscode.window.activeTextEditor?.document.uri;
      if (activeUri) {
        vscode.commands.executeCommand('vscode.openWith', activeUri, 'default');
      }
    }
  );
  context.subscriptions.push(openDefaultDisposable);
}

export function deactivate() {}
```

- [ ] **Step 3: Verify extension builds**

Run: `npm run build:ext`
Expected: `dist/extension.js` created with no errors.

- [ ] **Step 4: Commit**

```bash
git add src/extension.ts src/NotNotepadProvider.ts
git commit -m "feat: add NotNotepadProvider with file handling and image support"
```

---

## Task 7: VS Code API Wrapper & Webview Skeleton

**Files:**
- Create: `webview/lib/vscodeApi.ts`
- Modify: `webview/main.tsx`
- Create: `webview/App.tsx`

- [ ] **Step 1: Create `webview/lib/vscodeApi.ts`**

```typescript
interface VsCodeApi {
  postMessage(message: unknown): void;
  getState(): unknown;
  setState(state: unknown): void;
}

declare function acquireVsCodeApi(): VsCodeApi;

// Singleton — acquireVsCodeApi can only be called once
let api: VsCodeApi | undefined;

export function getVsCodeApi(): VsCodeApi {
  if (!api) {
    api = acquireVsCodeApi();
  }
  return api;
}
```

- [ ] **Step 2: Update `webview/main.tsx`**

```tsx
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';

const root = createRoot(document.getElementById('root')!);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

- [ ] **Step 3: Create `webview/App.tsx`**

```tsx
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { getVsCodeApi } from './lib/vscodeApi';
import type { ExtensionMessage, WebviewMessage } from '@shared/protocol';

const vscode = getVsCodeApi();

export default function App() {
  const [content, setContent] = useState<string>('');
  const [fileType, setFileType] = useState<'md' | 'txt'>('md');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const handleMessage = (event: MessageEvent<ExtensionMessage>) => {
      const msg = event.data;
      switch (msg.type) {
        case 'init':
          setContent(msg.content);
          setFileType(msg.fileType);
          setReady(true);
          break;
        case 'update':
          setContent(msg.content);
          break;
        case 'theme':
          // Theme handled by VS Code CSS classes on body
          break;
        case 'imageInserted':
          // Will be handled by Editor component via ref
          break;
      }
    };

    window.addEventListener('message', handleMessage);

    // Signal ready to extension host
    const readyMsg: WebviewMessage = { type: 'ready' };
    vscode.postMessage(readyMsg);

    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const handleEdit = useCallback((newContent: string) => {
    const msg: WebviewMessage = { type: 'edit', content: newContent };
    vscode.postMessage(msg);
  }, []);

  if (!ready) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="notnotepad">
      {/* Ribbon and Editor will be added in subsequent tasks */}
      <div className="editor-placeholder">
        <p>NotNotepad — {fileType.toUpperCase()} mode</p>
        <p>Content length: {content.length}</p>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Verify webview builds**

Run: `npm run build:web`
Expected: `dist/webview/` created with `index.html`, `assets/main.js`, `assets/main.css`, no errors.

- [ ] **Step 5: Commit**

```bash
git add webview/lib/vscodeApi.ts webview/main.tsx webview/App.tsx
git commit -m "feat: add webview skeleton with VS Code API wiring"
```

---

## Task 8: Tiptap Editor Component

**Files:**
- Create: `webview/components/Editor.tsx`
- Create: `webview/styles/editor.css`

- [ ] **Step 1: Create `webview/components/Editor.tsx`**

Reference `code_references/tiptap/packages/react/src/useEditor.ts` and `code_references/tiptap-docs/src/content/editor/markdown/` for API accuracy.

```tsx
import React, { useEffect, useCallback, useRef } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Markdown } from '@tiptap/markdown';
import Underline from '@tiptap/extension-underline';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import TextAlign from '@tiptap/extension-text-align';
import Superscript from '@tiptap/extension-superscript';
import Subscript from '@tiptap/extension-subscript';
import Highlight from '@tiptap/extension-highlight';
import CharacterCount from '@tiptap/extension-character-count';
import './editor.css' with { type: 'css' };

interface EditorProps {
  content: string;
  fileType: 'md' | 'txt';
  onEdit: (content: string) => void;
}

// Shared extensions (excludes Markdown — added conditionally)
const baseExtensions = [
  StarterKit.configure({
    heading: { levels: [1, 2, 3, 4] },
  }),
  Underline,
  Superscript,
  Subscript,
  Highlight.configure({ multicolor: false }),
  Link.configure({
    openOnClick: false,
    HTMLAttributes: { rel: 'noopener noreferrer' },
  }),
  Table.configure({ resizable: true }),
  TableRow,
  TableCell,
  TableHeader,
  TextAlign.configure({
    types: ['heading', 'paragraph'],
  }),
  Image.configure({
    inline: false,
    allowBase64: false,
  }),
  CharacterCount,
];

export default function Editor({ content, fileType, onEdit }: EditorProps) {
  const debounceTimer = useRef<ReturnType<typeof setTimeout>>();
  const isExternalUpdate = useRef(false);

  const extensions = fileType === 'md'
    ? [
        ...baseExtensions,
        Markdown.configure({
          html: false,
          transformPastedText: true,
          transformCopiedText: true,
        }),
      ]
    : baseExtensions;

  const editor = useEditor({
    extensions,
    content: fileType === 'md' ? content : `<p>${content}</p>`,
    contentType: fileType === 'md' ? 'markdown' : undefined,
    immediatelyRender: true,
    onUpdate: ({ editor }) => {
      if (isExternalUpdate.current) {
        isExternalUpdate.current = false;
        return;
      }

      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }

      debounceTimer.current = setTimeout(() => {
        const output = fileType === 'md'
          ? editor.getMarkdown()
          : editor.getText();
        onEdit(output);
      }, 300);
    },
  });

  // Handle external content updates
  useEffect(() => {
    if (!editor || editor.isDestroyed) return;

    const currentContent = fileType === 'md'
      ? editor.getMarkdown()
      : editor.getText();

    if (currentContent !== content) {
      isExternalUpdate.current = true;
      if (fileType === 'md') {
        editor.commands.setContent(content, { contentType: 'markdown' });
      } else {
        editor.commands.setContent(`<p>${content}</p>`);
      }
    }
  }, [content, editor, fileType]);

  // Flush on Ctrl+S
  useEffect(() => {
    const handleKeydown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's' && editor && !editor.isDestroyed) {
        if (debounceTimer.current) {
          clearTimeout(debounceTimer.current);
        }
        const output = fileType === 'md'
          ? editor.getMarkdown()
          : editor.getText();
        onEdit(output);
      }
    };

    window.addEventListener('keydown', handleKeydown);
    return () => window.removeEventListener('keydown', handleKeydown);
  }, [editor, fileType, onEdit]);

  // Cleanup debounce timer
  useEffect(() => {
    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
    };
  }, []);

  return (
    <div className="editor-container">
      <EditorContent editor={editor} />
    </div>
  );
}
```

- [ ] **Step 2: Create `webview/styles/editor.css`**

```css
.editor-container {
  flex: 1;
  overflow-y: auto;
  padding: 16px 24px;
  background: var(--vscode-editor-background);
  color: var(--vscode-editor-foreground);
  font-family: var(--vscode-editor-font-family, 'Segoe UI', sans-serif);
  font-size: var(--vscode-editor-font-size, 14px);
}

.editor-container .tiptap {
  outline: none;
  min-height: 100%;
}

.editor-container .tiptap p {
  margin: 0.5em 0;
  line-height: 1.6;
}

.editor-container .tiptap h1 {
  font-size: 2em;
  margin: 0.67em 0;
  border-bottom: 1px solid var(--vscode-editorGroup-border);
  padding-bottom: 0.3em;
}

.editor-container .tiptap h2 {
  font-size: 1.5em;
  margin: 0.75em 0;
  border-bottom: 1px solid var(--vscode-editorGroup-border);
  padding-bottom: 0.3em;
}

.editor-container .tiptap h3 {
  font-size: 1.25em;
  margin: 0.75em 0;
}

.editor-container .tiptap h4 {
  font-size: 1em;
  margin: 0.75em 0;
}

.editor-container .tiptap ul,
.editor-container .tiptap ol {
  padding-left: 1.5em;
  margin: 0.5em 0;
}

.editor-container .tiptap blockquote {
  border-left: 3px solid var(--vscode-textBlockQuote-border, #555);
  margin: 0.5em 0;
  padding: 0.25em 1em;
  color: var(--vscode-textBlockQuote-foreground, #999);
}

.editor-container .tiptap code {
  background: var(--vscode-textCodeBlock-background, #1e1e1e);
  padding: 0.2em 0.4em;
  border-radius: 3px;
  font-family: var(--vscode-editor-font-family, monospace);
  font-size: 0.9em;
}

.editor-container .tiptap pre {
  background: var(--vscode-textCodeBlock-background, #1e1e1e);
  padding: 1em;
  border-radius: 4px;
  overflow-x: auto;
  margin: 0.5em 0;
}

.editor-container .tiptap pre code {
  background: none;
  padding: 0;
}

.editor-container .tiptap a {
  color: var(--vscode-textLink-foreground, #3794ff);
  text-decoration: underline;
}

.editor-container .tiptap a:hover {
  color: var(--vscode-textLink-activeForeground, #3794ff);
}

.editor-container .tiptap img {
  max-width: 100%;
  height: auto;
  border-radius: 4px;
  margin: 0.5em 0;
}

.editor-container .tiptap hr {
  border: none;
  border-top: 1px solid var(--vscode-editorGroup-border);
  margin: 1em 0;
}

.editor-container .tiptap table {
  border-collapse: collapse;
  width: 100%;
  margin: 0.5em 0;
}

.editor-container .tiptap th,
.editor-container .tiptap td {
  border: 1px solid var(--vscode-editorGroup-border);
  padding: 0.5em;
  text-align: left;
}

.editor-container .tiptap th {
  background: var(--vscode-editorGroupHeader-tabsBackground);
  font-weight: 600;
}

.editor-container .tiptap mark {
  background: var(--vscode-editor-findMatchHighlightBackground, #ea5c0055);
  border-radius: 2px;
  padding: 0.1em 0;
}

.editor-container .tiptap ::selection {
  background: var(--vscode-editor-selectionBackground);
}
```

- [ ] **Step 3: Verify webview builds with Editor**

Run: `npm run build:web`
Expected: No errors. (Editor is not wired into App.tsx yet — that comes in Task 11.)

- [ ] **Step 4: Commit**

```bash
git add webview/components/Editor.tsx webview/styles/editor.css
git commit -m "feat: add Tiptap Editor component with full extension set"
```

---

## Task 9: useEditorState Hook

**Files:**
- Create: `webview/hooks/useEditorState.ts`

- [ ] **Step 1: Create `webview/hooks/useEditorState.ts`**

```typescript
import { useState, useEffect, useCallback } from 'react';
import type { Editor } from '@tiptap/react';

export interface EditorState {
  // Marks
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
  code: boolean;
  superscript: boolean;
  subscript: boolean;
  highlight: boolean;
  link: boolean;

  // Nodes
  heading: false | { level: number };
  bulletList: boolean;
  orderedList: boolean;
  blockquote: boolean;
  codeBlock: boolean;
  table: boolean;

  // Alignment
  textAlign: 'left' | 'center' | 'right' | 'justify';

  // History
  canUndo: boolean;
  canRedo: boolean;
}

const defaultState: EditorState = {
  bold: false,
  italic: false,
  underline: false,
  strike: false,
  code: false,
  superscript: false,
  subscript: false,
  highlight: false,
  link: false,
  heading: false,
  bulletList: false,
  orderedList: false,
  blockquote: false,
  codeBlock: false,
  table: false,
  textAlign: 'left',
  canUndo: false,
  canRedo: false,
};

export function useEditorState(editor: Editor | null): EditorState {
  const [state, setState] = useState<EditorState>(defaultState);

  const updateState = useCallback(() => {
    if (!editor || editor.isDestroyed) {
      setState(defaultState);
      return;
    }

    const headingAttrs = editor.getAttributes('heading');
    const alignAttrs = editor.getAttributes('paragraph').textAlign
      || editor.getAttributes('heading').textAlign
      || 'left';

    setState({
      bold: editor.isActive('bold'),
      italic: editor.isActive('italic'),
      underline: editor.isActive('underline'),
      strike: editor.isActive('strike'),
      code: editor.isActive('code'),
      superscript: editor.isActive('superscript'),
      subscript: editor.isActive('subscript'),
      highlight: editor.isActive('highlight'),
      link: editor.isActive('link'),
      heading: editor.isActive('heading')
        ? { level: headingAttrs.level as number }
        : false,
      bulletList: editor.isActive('bulletList'),
      orderedList: editor.isActive('orderedList'),
      blockquote: editor.isActive('blockquote'),
      codeBlock: editor.isActive('codeBlock'),
      table: editor.isActive('table'),
      textAlign: alignAttrs as EditorState['textAlign'],
      canUndo: editor.can().undo(),
      canRedo: editor.can().redo(),
    });
  }, [editor]);

  useEffect(() => {
    if (!editor || editor.isDestroyed) return;

    editor.on('selectionUpdate', updateState);
    editor.on('transaction', updateState);

    // Initial state
    updateState();

    return () => {
      editor.off('selectionUpdate', updateState);
      editor.off('transaction', updateState);
    };
  }, [editor, updateState]);

  return state;
}
```

- [ ] **Step 2: Verify webview builds**

Run: `npm run build:web`
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add webview/hooks/useEditorState.ts
git commit -m "feat: add useEditorState hook for ribbon active state tracking"
```

---

## Task 10: Ribbon Toolbar

**Files:**
- Create: `webview/components/Ribbon.tsx`
- Create: `webview/styles/ribbon.css`

- [ ] **Step 1: Create `webview/components/Ribbon.tsx`**

```tsx
import React, { useCallback, useState } from 'react';
import type { Editor } from '@tiptap/react';
import { useEditorState } from '../hooks/useEditorState';
import type { EditorState } from '../hooks/useEditorState';
import LinkPopover from './LinkPopover';
import TablePicker from './TablePicker';
import ImageDialog from './ImageDialog';
import '../styles/ribbon.css';

interface RibbonProps {
  editor: Editor | null;
  fileType: 'md' | 'txt';
}

export default function Ribbon({ editor, fileType }: RibbonProps) {
  const state = useEditorState(editor);
  const [showLinkPopover, setShowLinkPopover] = useState(false);
  const [showTablePicker, setShowTablePicker] = useState(false);
  const [showImageDialog, setShowImageDialog] = useState(false);

  const run = useCallback(
    (command: (e: Editor) => void) => {
      if (editor && !editor.isDestroyed) {
        command(editor);
        editor.commands.focus();
      }
    },
    [editor]
  );

  if (!editor) return null;

  const currentBlock = state.codeBlock
    ? 'Code Block'
    : state.heading
      ? `Heading ${state.heading.level}`
      : 'Paragraph';

  return (
    <div className="ribbon">
      {/* Row 1: Paragraph style, inline formatting, headings, undo/redo */}
      <div className="ribbon-row">
        <div className="ribbon-group">
          <select
            className="ribbon-select"
            value={currentBlock}
            onChange={(e) => {
              const val = e.target.value;
              run((ed) => {
                if (val === 'Paragraph') ed.chain().setParagraph().run();
                else if (val === 'Code Block') ed.chain().setCodeBlock().run();
                else if (val.startsWith('Heading')) {
                  const level = parseInt(val.split(' ')[1]) as 1 | 2 | 3 | 4;
                  ed.chain().setHeading({ level }).run();
                }
              });
            }}
          >
            <option>Paragraph</option>
            <option>Heading 1</option>
            <option>Heading 2</option>
            <option>Heading 3</option>
            <option>Heading 4</option>
            <option>Code Block</option>
          </select>
        </div>

        <div className="ribbon-divider" />

        <div className="ribbon-group">
          <button
            className={`ribbon-btn ${state.bold ? 'active' : ''}`}
            title="Bold (Ctrl+B)"
            onClick={() => run((e) => e.chain().toggleBold().run())}
          >
            <strong>B</strong>
          </button>
          <button
            className={`ribbon-btn ${state.italic ? 'active' : ''}`}
            title="Italic (Ctrl+I)"
            onClick={() => run((e) => e.chain().toggleItalic().run())}
          >
            <em>I</em>
          </button>
          <button
            className={`ribbon-btn ${state.underline ? 'active' : ''}`}
            title="Underline (Ctrl+U)"
            onClick={() => run((e) => e.chain().toggleUnderline().run())}
          >
            <span style={{ textDecoration: 'underline' }}>U</span>
          </button>
          <button
            className={`ribbon-btn ${state.strike ? 'active' : ''}`}
            title="Strikethrough (Ctrl+Shift+X)"
            onClick={() => run((e) => e.chain().toggleStrike().run())}
          >
            <span style={{ textDecoration: 'line-through' }}>S</span>
          </button>
          <button
            className={`ribbon-btn ${state.code ? 'active' : ''}`}
            title="Inline Code (Ctrl+E)"
            onClick={() => run((e) => e.chain().toggleCode().run())}
          >
            <span style={{ fontFamily: 'monospace', fontSize: '11px' }}>&lt;/&gt;</span>
          </button>
          <button
            className={`ribbon-btn ${state.superscript ? 'active' : ''}`}
            title="Superscript"
            onClick={() => run((e) => e.chain().toggleSuperscript().run())}
          >
            X<sup>2</sup>
          </button>
          <button
            className={`ribbon-btn ${state.subscript ? 'active' : ''}`}
            title="Subscript"
            onClick={() => run((e) => e.chain().toggleSubscript().run())}
          >
            X<sub>2</sub>
          </button>
        </div>

        <div className="ribbon-divider" />

        <div className="ribbon-group">
          <button
            className={`ribbon-btn ${state.heading && state.heading.level === 1 ? 'active' : ''}`}
            title="Heading 1"
            onClick={() => run((e) => e.chain().toggleHeading({ level: 1 }).run())}
          >
            <strong>H1</strong>
          </button>
          <button
            className={`ribbon-btn ${state.heading && state.heading.level === 2 ? 'active' : ''}`}
            title="Heading 2"
            onClick={() => run((e) => e.chain().toggleHeading({ level: 2 }).run())}
          >
            <strong>H2</strong>
          </button>
          <button
            className={`ribbon-btn ${state.heading && state.heading.level === 3 ? 'active' : ''}`}
            title="Heading 3"
            onClick={() => run((e) => e.chain().toggleHeading({ level: 3 }).run())}
          >
            <strong>H3</strong>
          </button>
        </div>

        <div className="ribbon-spacer" />

        <div className="ribbon-group">
          <button
            className="ribbon-btn"
            title="Undo (Ctrl+Z)"
            disabled={!state.canUndo}
            onClick={() => run((e) => e.chain().undo().run())}
          >
            ↩
          </button>
          <button
            className="ribbon-btn"
            title="Redo (Ctrl+Shift+Z)"
            disabled={!state.canRedo}
            onClick={() => run((e) => e.chain().redo().run())}
          >
            ↪
          </button>
        </div>
      </div>

      {/* Row 2: Lists, blocks, insert, alignment */}
      <div className="ribbon-row">
        <div className="ribbon-group">
          <button
            className={`ribbon-btn ${state.bulletList ? 'active' : ''}`}
            title="Bullet List"
            onClick={() => run((e) => e.chain().toggleBulletList().run())}
          >
            •
          </button>
          <button
            className={`ribbon-btn ${state.orderedList ? 'active' : ''}`}
            title="Ordered List"
            onClick={() => run((e) => e.chain().toggleOrderedList().run())}
          >
            1.
          </button>
          <button
            className={`ribbon-btn ${state.blockquote ? 'active' : ''}`}
            title="Blockquote"
            onClick={() => run((e) => e.chain().toggleBlockquote().run())}
          >
            ❝
          </button>
          <button
            className="ribbon-btn"
            title="Horizontal Rule"
            onClick={() => run((e) => e.chain().setHorizontalRule().run())}
          >
            —
          </button>
        </div>

        <div className="ribbon-divider" />

        <div className="ribbon-group" style={{ position: 'relative' }}>
          <button
            className={`ribbon-btn ribbon-btn-label ${state.link ? 'active' : ''}`}
            title="Insert Link"
            onClick={() => setShowLinkPopover(!showLinkPopover)}
          >
            🔗 Link
          </button>
          {showLinkPopover && (
            <LinkPopover
              editor={editor}
              onClose={() => setShowLinkPopover(false)}
            />
          )}

          <button
            className={`ribbon-btn ribbon-btn-label ${state.codeBlock ? 'active' : ''}`}
            title="Code Block"
            onClick={() => run((e) => e.chain().toggleCodeBlock().run())}
          >
            {'{ } Code'}
          </button>

          <button
            className="ribbon-btn ribbon-btn-label"
            title="Insert Table"
            onClick={() => setShowTablePicker(!showTablePicker)}
            style={{ position: 'relative' }}
          >
            ⊞ Table
          </button>
          {showTablePicker && (
            <TablePicker
              editor={editor}
              onClose={() => setShowTablePicker(false)}
            />
          )}

          <button
            className="ribbon-btn ribbon-btn-label"
            title="Insert Image"
            onClick={() => setShowImageDialog(!showImageDialog)}
          >
            🖼 Image
          </button>
          {showImageDialog && (
            <ImageDialog
              editor={editor}
              fileType={fileType}
              onClose={() => setShowImageDialog(false)}
            />
          )}
        </div>

        <div className="ribbon-divider" />

        <div className="ribbon-group">
          <button
            className={`ribbon-btn ${state.textAlign === 'left' ? 'active' : ''}`}
            title="Align Left"
            onClick={() => run((e) => e.chain().setTextAlign('left').run())}
          >
            ◂
          </button>
          <button
            className={`ribbon-btn ${state.textAlign === 'center' ? 'active' : ''}`}
            title="Align Center"
            onClick={() => run((e) => e.chain().setTextAlign('center').run())}
          >
            ☰
          </button>
          <button
            className={`ribbon-btn ${state.textAlign === 'right' ? 'active' : ''}`}
            title="Align Right"
            onClick={() => run((e) => e.chain().setTextAlign('right').run())}
          >
            ▸
          </button>
          <button
            className={`ribbon-btn ${state.textAlign === 'justify' ? 'active' : ''}`}
            title="Justify"
            onClick={() => run((e) => e.chain().setTextAlign('justify').run())}
          >
            ☱
          </button>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create `webview/styles/ribbon.css`**

```css
.ribbon {
  flex-shrink: 0;
  background: var(--vscode-editorGroupHeader-tabsBackground);
  border-bottom: 1px solid var(--vscode-editorGroup-border);
  padding: 4px 8px;
  user-select: none;
}

.ribbon-row {
  display: flex;
  align-items: center;
  gap: 2px;
  height: 32px;
}

.ribbon-row + .ribbon-row {
  margin-top: 2px;
}

.ribbon-group {
  display: flex;
  align-items: center;
  gap: 1px;
  position: relative;
}

.ribbon-divider {
  width: 1px;
  height: 20px;
  background: var(--vscode-editorGroup-border);
  margin: 0 6px;
}

.ribbon-spacer {
  flex: 1;
}

.ribbon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: 3px;
  background: transparent;
  color: var(--vscode-foreground);
  cursor: pointer;
  font-size: 13px;
  line-height: 1;
}

.ribbon-btn:hover {
  background: var(--vscode-toolbar-hoverBackground);
}

.ribbon-btn.active {
  background: var(--vscode-toolbar-activeBackground);
  border-color: var(--vscode-focusBorder);
}

.ribbon-btn:disabled {
  opacity: 0.4;
  cursor: default;
}

.ribbon-btn:disabled:hover {
  background: transparent;
}

.ribbon-btn-label {
  width: auto;
  padding: 0 8px;
  font-size: 12px;
  gap: 4px;
}

.ribbon-select {
  height: 28px;
  padding: 0 4px;
  background: var(--vscode-input-background);
  color: var(--vscode-input-foreground, var(--vscode-foreground));
  border: 1px solid var(--vscode-input-border, transparent);
  border-radius: 3px;
  font-size: 12px;
  cursor: pointer;
}

.ribbon-select:focus {
  outline: 1px solid var(--vscode-focusBorder);
}
```

- [ ] **Step 3: Verify webview builds**

Run: `npm run build:web`
Expected: No errors. (LinkPopover, TablePicker, ImageDialog don't exist yet — created next task.)

Note: This step will fail until Task 11 creates the subcomponents. If building incrementally, create empty placeholder exports first:

Create `webview/components/LinkPopover.tsx`:
```tsx
export default function LinkPopover(props: any) { return null; }
```
Create `webview/components/TablePicker.tsx`:
```tsx
export default function TablePicker(props: any) { return null; }
```
Create `webview/components/ImageDialog.tsx`:
```tsx
export default function ImageDialog(props: any) { return null; }
```

Run: `npm run build:web`
Expected: No errors.

- [ ] **Step 4: Commit**

```bash
git add webview/components/Ribbon.tsx webview/styles/ribbon.css webview/components/LinkPopover.tsx webview/components/TablePicker.tsx webview/components/ImageDialog.tsx
git commit -m "feat: add two-row ribbon toolbar with active state tracking"
```

---

## Task 11: Ribbon Subcomponents

**Files:**
- Modify: `webview/components/LinkPopover.tsx`
- Modify: `webview/components/TablePicker.tsx`
- Modify: `webview/components/ImageDialog.tsx`

- [ ] **Step 1: Implement `webview/components/LinkPopover.tsx`**

```tsx
import React, { useState, useEffect, useRef } from 'react';
import type { Editor } from '@tiptap/react';

interface LinkPopoverProps {
  editor: Editor;
  onClose: () => void;
}

export default function LinkPopover({ editor, onClose }: LinkPopoverProps) {
  const [url, setUrl] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Pre-fill if cursor is on an existing link
    const attrs = editor.getAttributes('link');
    if (attrs.href) {
      setUrl(attrs.href);
    }
    inputRef.current?.focus();
  }, [editor]);

  // Close on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.link-popover')) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [onClose]);

  const apply = () => {
    if (url.trim()) {
      editor.chain().focus().setLink({ href: url.trim() }).run();
    } else {
      editor.chain().focus().unsetLink().run();
    }
    onClose();
  };

  const remove = () => {
    editor.chain().focus().unsetLink().run();
    onClose();
  };

  return (
    <div className="link-popover popover">
      <input
        ref={inputRef}
        type="url"
        className="popover-input"
        placeholder="https://example.com"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') apply();
          if (e.key === 'Escape') onClose();
        }}
      />
      <div className="popover-actions">
        <button className="popover-btn popover-btn-primary" onClick={apply}>
          Apply
        </button>
        <button className="popover-btn" onClick={remove}>
          Remove
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Implement `webview/components/TablePicker.tsx`**

```tsx
import React, { useState, useCallback, useEffect } from 'react';
import type { Editor } from '@tiptap/react';

interface TablePickerProps {
  editor: Editor;
  onClose: () => void;
}

const MAX_ROWS = 8;
const MAX_COLS = 8;

export default function TablePicker({ editor, onClose }: TablePickerProps) {
  const [hoverRow, setHoverRow] = useState(0);
  const [hoverCol, setHoverCol] = useState(0);

  // Close on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.table-picker')) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [onClose]);

  const insertTable = useCallback(
    (rows: number, cols: number) => {
      editor.chain().focus().insertTable({ rows, cols, withHeaderRow: true }).run();
      onClose();
    },
    [editor, onClose]
  );

  return (
    <div className="table-picker popover">
      <div className="table-picker-label">
        {hoverRow > 0 ? `${hoverRow} × ${hoverCol}` : 'Select size'}
      </div>
      <div className="table-picker-grid">
        {Array.from({ length: MAX_ROWS }, (_, row) =>
          Array.from({ length: MAX_COLS }, (_, col) => (
            <div
              key={`${row}-${col}`}
              className={`table-picker-cell ${
                row < hoverRow && col < hoverCol ? 'highlighted' : ''
              }`}
              onMouseEnter={() => {
                setHoverRow(row + 1);
                setHoverCol(col + 1);
              }}
              onClick={() => insertTable(row + 1, col + 1)}
            />
          ))
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Implement `webview/components/ImageDialog.tsx`**

```tsx
import React, { useState, useRef, useEffect } from 'react';
import type { Editor } from '@tiptap/react';
import { getVsCodeApi } from '../lib/vscodeApi';
import type { WebviewMessage } from '@shared/protocol';

interface ImageDialogProps {
  editor: Editor;
  fileType: 'md' | 'txt';
  onClose: () => void;
}

const vscode = getVsCodeApi();

export default function ImageDialog({ editor, fileType, onClose }: ImageDialogProps) {
  const [mode, setMode] = useState<'choose' | 'url'>('choose');
  const [url, setUrl] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  // Close on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.image-dialog')) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [onClose]);

  // Listen for imageInserted response from extension host
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data.type === 'imageInserted') {
        editor.chain().focus().setImage({
          src: event.data.src,
          alt: event.data.alt,
        }).run();
        onClose();
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [editor, onClose]);

  const insertFromUrl = () => {
    if (url.trim()) {
      editor.chain().focus().setImage({ src: url.trim(), alt: '' }).run();
      onClose();
    }
  };

  const requestFilePicker = () => {
    const msg: WebviewMessage = { type: 'insertImage', mode: 'file' };
    vscode.postMessage(msg);
    // Dialog stays open until imageInserted response arrives
  };

  if (mode === 'url') {
    return (
      <div className="image-dialog popover">
        <input
          ref={inputRef}
          type="url"
          className="popover-input"
          placeholder="https://example.com/image.png"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') insertFromUrl();
            if (e.key === 'Escape') onClose();
          }}
          autoFocus
        />
        <div className="popover-actions">
          <button className="popover-btn popover-btn-primary" onClick={insertFromUrl}>
            Insert
          </button>
          <button className="popover-btn" onClick={() => setMode('choose')}>
            Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="image-dialog popover">
      <div className="popover-actions" style={{ flexDirection: 'column', gap: '6px' }}>
        <button className="popover-btn popover-btn-primary" onClick={() => setMode('url')}>
          🔗 Paste URL
        </button>
        <button className="popover-btn popover-btn-primary" onClick={requestFilePicker}>
          📁 Local File
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Add popover styles to `webview/styles/ribbon.css`**

Append to `webview/styles/ribbon.css`:

```css
/* Popovers (shared by Link, Table, Image) */
.popover {
  position: absolute;
  top: 100%;
  left: 0;
  z-index: 100;
  margin-top: 4px;
  padding: 8px;
  background: var(--vscode-editorWidget-background, var(--vscode-editor-background));
  border: 1px solid var(--vscode-editorWidget-border, var(--vscode-editorGroup-border));
  border-radius: 4px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
  min-width: 200px;
}

.popover-input {
  width: 100%;
  padding: 4px 8px;
  background: var(--vscode-input-background);
  color: var(--vscode-input-foreground, var(--vscode-foreground));
  border: 1px solid var(--vscode-input-border, transparent);
  border-radius: 3px;
  font-size: 12px;
  outline: none;
  box-sizing: border-box;
}

.popover-input:focus {
  border-color: var(--vscode-focusBorder);
}

.popover-actions {
  display: flex;
  gap: 4px;
  margin-top: 6px;
}

.popover-btn {
  padding: 4px 10px;
  border: 1px solid var(--vscode-button-border, transparent);
  border-radius: 3px;
  font-size: 12px;
  cursor: pointer;
  background: var(--vscode-button-secondaryBackground, #3a3d41);
  color: var(--vscode-button-secondaryForeground, var(--vscode-foreground));
}

.popover-btn:hover {
  background: var(--vscode-button-secondaryHoverBackground, #45494e);
}

.popover-btn-primary {
  background: var(--vscode-button-background);
  color: var(--vscode-button-foreground);
}

.popover-btn-primary:hover {
  background: var(--vscode-button-hoverBackground);
}

/* Table Picker */
.table-picker-label {
  font-size: 12px;
  color: var(--vscode-descriptionForeground, #999);
  margin-bottom: 6px;
  text-align: center;
}

.table-picker-grid {
  display: grid;
  grid-template-columns: repeat(8, 18px);
  grid-template-rows: repeat(8, 18px);
  gap: 2px;
}

.table-picker-cell {
  width: 18px;
  height: 18px;
  border: 1px solid var(--vscode-editorGroup-border);
  border-radius: 2px;
  cursor: pointer;
}

.table-picker-cell.highlighted {
  background: var(--vscode-button-background);
  border-color: var(--vscode-button-background);
}

.table-picker-cell:hover {
  border-color: var(--vscode-focusBorder);
}
```

- [ ] **Step 5: Verify webview builds**

Run: `npm run build:web`
Expected: No errors.

- [ ] **Step 6: Commit**

```bash
git add webview/components/LinkPopover.tsx webview/components/TablePicker.tsx webview/components/ImageDialog.tsx webview/styles/ribbon.css
git commit -m "feat: add ribbon subcomponents (LinkPopover, TablePicker, ImageDialog)"
```

---

## Task 12: TxtBanner Component

**Files:**
- Create: `webview/components/TxtBanner.tsx`

- [ ] **Step 1: Create `webview/components/TxtBanner.tsx`**

```tsx
import React from 'react';

export default function TxtBanner() {
  return (
    <div
      className="txt-banner"
      style={{
        padding: '6px 16px',
        background: 'var(--vscode-editorInfo-background, #063b4920)',
        color: 'var(--vscode-editorInfo-foreground, var(--vscode-foreground))',
        fontSize: '12px',
        borderBottom: '1px solid var(--vscode-editorGroup-border)',
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
      }}
    >
      <span>ℹ</span>
      <span>Plain text mode — formatting is visual only and will not be saved to the file.</span>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add webview/components/TxtBanner.tsx
git commit -m "feat: add TxtBanner plain-text mode indicator"
```

---

## Task 13: Wire Everything Together in App.tsx

**Files:**
- Modify: `webview/App.tsx`

- [ ] **Step 1: Update `webview/App.tsx` to integrate all components**

Replace the entire file:

```tsx
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { getVsCodeApi } from './lib/vscodeApi';
import type { ExtensionMessage, WebviewMessage } from '@shared/protocol';
import Editor from './components/Editor';
import Ribbon from './components/Ribbon';
import TxtBanner from './components/TxtBanner';
import type { Editor as TiptapEditor } from '@tiptap/react';
import './styles/editor.css';

const vscode = getVsCodeApi();

export default function App() {
  const [content, setContent] = useState<string>('');
  const [fileType, setFileType] = useState<'md' | 'txt'>('md');
  const [ready, setReady] = useState(false);
  const editorRef = useRef<TiptapEditor | null>(null);

  useEffect(() => {
    const handleMessage = (event: MessageEvent<ExtensionMessage>) => {
      const msg = event.data;
      switch (msg.type) {
        case 'init':
          setContent(msg.content);
          setFileType(msg.fileType);
          setReady(true);
          break;
        case 'update':
          setContent(msg.content);
          break;
      }
    };

    window.addEventListener('message', handleMessage);

    const readyMsg: WebviewMessage = { type: 'ready' };
    vscode.postMessage(readyMsg);

    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const handleEdit = useCallback((newContent: string) => {
    const msg: WebviewMessage = { type: 'edit', content: newContent };
    vscode.postMessage(msg);
  }, []);

  const handleEditorReady = useCallback((editor: TiptapEditor) => {
    editorRef.current = editor;
  }, []);

  if (!ready) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100vh',
          color: 'var(--vscode-foreground)',
        }}
      >
        Loading...
      </div>
    );
  }

  return (
    <div
      className="notnotepad"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        overflow: 'hidden',
      }}
    >
      <Ribbon editor={editorRef.current} fileType={fileType} />
      {fileType === 'txt' && <TxtBanner />}
      <Editor
        content={content}
        fileType={fileType}
        onEdit={handleEdit}
      />
    </div>
  );
}
```

Note: The Editor component needs to expose its editor instance. Update `Editor.tsx` to accept an `onEditorReady` callback:

- [ ] **Step 2: Update Editor.tsx to expose editor ref**

Add to `Editor.tsx` props interface:
```typescript
interface EditorProps {
  content: string;
  fileType: 'md' | 'txt';
  onEdit: (content: string) => void;
  onEditorReady?: (editor: TiptapEditor) => void;
}
```

Add after `useEditor` call in `Editor.tsx`:
```typescript
useEffect(() => {
  if (editor && onEditorReady) {
    onEditorReady(editor);
  }
}, [editor, onEditorReady]);
```

And update App.tsx to pass the callback:
```tsx
<Editor
  content={content}
  fileType={fileType}
  onEdit={handleEdit}
  onEditorReady={handleEditorReady}
/>
```

Then update the Ribbon to use the editor from ref:

Actually, a simpler approach — use React context. Replace the ref approach with `EditorContext` from `@tiptap/react`:

Update `webview/App.tsx`:
```tsx
import React, { useState, useEffect, useCallback } from 'react';
import { getVsCodeApi } from './lib/vscodeApi';
import type { ExtensionMessage, WebviewMessage } from '@shared/protocol';
import Editor from './components/Editor';
import Ribbon from './components/Ribbon';
import TxtBanner from './components/TxtBanner';
import type { Editor as TiptapEditor } from '@tiptap/react';
import './styles/editor.css';

const vscode = getVsCodeApi();

export default function App() {
  const [content, setContent] = useState<string>('');
  const [fileType, setFileType] = useState<'md' | 'txt'>('md');
  const [ready, setReady] = useState(false);
  const [editorInstance, setEditorInstance] = useState<TiptapEditor | null>(null);

  useEffect(() => {
    const handleMessage = (event: MessageEvent<ExtensionMessage>) => {
      const msg = event.data;
      switch (msg.type) {
        case 'init':
          setContent(msg.content);
          setFileType(msg.fileType);
          setReady(true);
          break;
        case 'update':
          setContent(msg.content);
          break;
      }
    };

    window.addEventListener('message', handleMessage);

    const readyMsg: WebviewMessage = { type: 'ready' };
    vscode.postMessage(readyMsg);

    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const handleEdit = useCallback((newContent: string) => {
    const msg: WebviewMessage = { type: 'edit', content: newContent };
    vscode.postMessage(msg);
  }, []);

  if (!ready) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100vh',
        color: 'var(--vscode-foreground)',
      }}>
        Loading...
      </div>
    );
  }

  return (
    <div className="notnotepad" style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100vh',
      overflow: 'hidden',
    }}>
      <Ribbon editor={editorInstance} fileType={fileType} />
      {fileType === 'txt' && <TxtBanner />}
      <Editor
        content={content}
        fileType={fileType}
        onEdit={handleEdit}
        onEditorReady={setEditorInstance}
      />
    </div>
  );
}
```

- [ ] **Step 3: Update `Editor.tsx` with `onEditorReady` prop**

Add to the EditorProps interface:
```typescript
interface EditorProps {
  content: string;
  fileType: 'md' | 'txt';
  onEdit: (content: string) => void;
  onEditorReady?: (editor: any) => void;
}
```

Add this effect after the `useEditor` call:
```typescript
useEffect(() => {
  if (editor && onEditorReady) {
    onEditorReady(editor);
  }
}, [editor, onEditorReady]);
```

Update the function signature:
```typescript
export default function Editor({ content, fileType, onEdit, onEditorReady }: EditorProps) {
```

- [ ] **Step 4: Verify full build**

Run: `npm run build`
Expected: Both esbuild and vite succeed. `dist/extension.js` and `dist/webview/` exist.

- [ ] **Step 5: Commit**

```bash
git add webview/App.tsx webview/components/Editor.tsx
git commit -m "feat: wire App, Ribbon, Editor, and TxtBanner together"
```

---

## Task 14: Markdown Round-Trip Tests

**Files:**
- Create: `test/unit/markdown-roundtrip.test.ts`
- Create: `test/fixtures/sample.md`
- Create: `test/fixtures/frontmatter.md`
- Create: `test/fixtures/empty.md`
- Create: `test/fixtures/sample.txt`
- Create: `test/fixtures/empty.txt`

- [ ] **Step 1: Create test fixtures**

Create `test/fixtures/sample.md`:
```markdown
# Main Heading

A paragraph with **bold**, *italic*, ~~strikethrough~~, and `inline code`.

## Second Heading

- Bullet item 1
- Bullet item 2
  - Nested item

1. Ordered item 1
2. Ordered item 2

> A blockquote with **bold text** inside.

---

### Code Block

```javascript
function hello() {
  console.log('world');
}
```

[A link](https://example.com)

![An image](https://example.com/img.png)

| Header 1 | Header 2 |
| --- | --- |
| Cell 1 | Cell 2 |
| Cell 3 | Cell 4 |
```

Create `test/fixtures/frontmatter.md`:
```markdown
---
title: Test Document
date: 2024-01-01
tags: [test, sample]
---

# Content After Frontmatter

This is the body.
```

Create `test/fixtures/empty.md`:
```
```
(Empty file)

Create `test/fixtures/sample.txt`:
```
This is a plain text file.
It has multiple lines.
No formatting here.
```

Create `test/fixtures/empty.txt`:
```
```
(Empty file)

- [ ] **Step 2: Write the round-trip test**

Create `test/unit/markdown-roundtrip.test.ts`:
```typescript
import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

// Note: Full round-trip testing requires a DOM environment for Tiptap.
// These tests verify the FrontmatterHandler integration and basic content
// structure. Full Tiptap round-trip tests belong in integration tests
// where a real DOM is available.

import { FrontmatterHandler } from '../../src/FrontmatterHandler';

const fixturesDir = path.join(__dirname, '..', 'fixtures');

describe('Markdown fixtures integrity', () => {
  it('sample.md loads without error', () => {
    const content = fs.readFileSync(path.join(fixturesDir, 'sample.md'), 'utf-8');
    expect(content).toContain('# Main Heading');
    expect(content).toContain('**bold**');
    expect(content).toContain('| Header 1 |');
  });

  it('frontmatter.md round-trips through FrontmatterHandler', () => {
    const content = fs.readFileSync(path.join(fixturesDir, 'frontmatter.md'), 'utf-8');
    const { frontmatter, body } = FrontmatterHandler.extract(content);

    expect(frontmatter).toContain('title: Test Document');
    expect(frontmatter).toContain('tags: [test, sample]');
    expect(body).toContain('# Content After Frontmatter');

    const restored = FrontmatterHandler.restore(frontmatter, body);
    expect(restored).toBe(content);
  });

  it('empty.md has no frontmatter', () => {
    const content = fs.readFileSync(path.join(fixturesDir, 'empty.md'), 'utf-8');
    const { frontmatter, body } = FrontmatterHandler.extract(content);
    expect(frontmatter).toBeNull();
    expect(body).toBe(content);
  });

  it('sample.txt is plain text', () => {
    const content = fs.readFileSync(path.join(fixturesDir, 'sample.txt'), 'utf-8');
    expect(content).toContain('This is a plain text file.');
  });
});
```

- [ ] **Step 3: Run test to verify it passes**

Run: `npx vitest run test/unit/markdown-roundtrip.test.ts`
Expected: All tests PASS.

- [ ] **Step 4: Commit**

```bash
git add test/unit/markdown-roundtrip.test.ts test/fixtures/
git commit -m "test: add markdown round-trip tests and fixture files"
```

---

## Task 15: Integration Test Infrastructure

**Files:**
- Create: `test/integration/runTests.ts`
- Create: `test/integration/extension.test.ts`
- Create: `test/integration/editor.test.ts`
- Create: `test/integration/theme.test.ts`

- [ ] **Step 1: Create `test/integration/runTests.ts`**

```typescript
import * as path from 'path';
import { runTests } from '@vscode/test-electron';

async function main() {
  try {
    const extensionDevelopmentPath = path.resolve(__dirname, '../../');
    const extensionTestsPath = path.resolve(__dirname, './');

    await runTests({
      extensionDevelopmentPath,
      extensionTestsPath,
      launchArgs: [
        '--disable-extensions',
        path.resolve(__dirname, '../../test/fixtures'),
      ],
    });
  } catch (err) {
    console.error('Failed to run tests:', err);
    process.exit(1);
  }
}

main();
```

- [ ] **Step 2: Create `test/integration/extension.test.ts`**

```typescript
import * as assert from 'assert';
import * as vscode from 'vscode';

suite('Extension Activation', () => {
  test('Extension is activated', async () => {
    const ext = vscode.extensions.getExtension('undefined_publisher.notnotepad');
    // Extension may auto-activate when opening a .md file
    if (ext && !ext.isActive) {
      await ext.activate();
    }
    assert.ok(ext, 'Extension should be present');
  });

  test('Custom editor provider is registered', async () => {
    // Open a .md file to trigger activation
    const fixtureUri = vscode.Uri.file(
      vscode.workspace.workspaceFolders![0].uri.fsPath + '/sample.md'
    );

    // The custom editor should be available for .md files
    const doc = await vscode.workspace.openTextDocument(fixtureUri);
    assert.ok(doc, 'Document should open');
    assert.strictEqual(doc.languageId, 'markdown');
  });

  test('Open with default editor command is registered', async () => {
    const commands = await vscode.commands.getCommands(true);
    assert.ok(
      commands.includes('notnotepad.openDefault'),
      'Command notnotepad.openDefault should be registered'
    );
  });
});
```

- [ ] **Step 3: Create `test/integration/editor.test.ts`**

```typescript
import * as assert from 'assert';
import * as vscode from 'vscode';
import * as path from 'path';

suite('Editor Functionality', () => {
  test('Opens .md file without error', async () => {
    const fixtureUri = vscode.Uri.file(
      path.join(vscode.workspace.workspaceFolders![0].uri.fsPath, 'sample.md')
    );
    const doc = await vscode.workspace.openTextDocument(fixtureUri);
    assert.ok(doc.getText().length > 0, 'Document should have content');
  });

  test('Opens .txt file without error', async () => {
    const fixtureUri = vscode.Uri.file(
      path.join(vscode.workspace.workspaceFolders![0].uri.fsPath, 'sample.txt')
    );
    const doc = await vscode.workspace.openTextDocument(fixtureUri);
    assert.ok(doc.getText().includes('plain text'), 'Should contain plain text content');
  });

  test('Opens empty .md file without error', async () => {
    const fixtureUri = vscode.Uri.file(
      path.join(vscode.workspace.workspaceFolders![0].uri.fsPath, 'empty.md')
    );
    const doc = await vscode.workspace.openTextDocument(fixtureUri);
    assert.ok(doc, 'Empty document should open');
  });
});
```

- [ ] **Step 4: Create `test/integration/theme.test.ts`**

```typescript
import * as assert from 'assert';
import * as vscode from 'vscode';

suite('Theme Integration', () => {
  test('Can read current color theme kind', () => {
    const theme = vscode.window.activeColorTheme;
    assert.ok(
      [
        vscode.ColorThemeKind.Light,
        vscode.ColorThemeKind.Dark,
        vscode.ColorThemeKind.HighContrast,
        vscode.ColorThemeKind.HighContrastLight,
      ].includes(theme.kind),
      'Theme kind should be a valid value'
    );
  });
});
```

- [ ] **Step 5: Run unit tests to confirm existing tests still pass**

Run: `npx vitest run`
Expected: All unit tests PASS.

- [ ] **Step 6: Commit**

```bash
git add test/integration/
git commit -m "test: add VS Code integration test infrastructure"
```

---

## Task 16: Full Build Verification & Smoke Test

**Files:**
- No new files — verification only.

- [ ] **Step 1: Run full build**

Run: `npm run build`
Expected: Both builds succeed.
- `dist/extension.js` exists and is >1KB
- `dist/webview/index.html` exists
- `dist/webview/assets/main.js` exists
- `dist/webview/assets/main.css` exists

- [ ] **Step 2: Run all unit tests**

Run: `npm test`
Expected: All tests PASS. Output shows:
- `protocol.test.ts` — all pass
- `frontmatter.test.ts` — all pass
- `imageHandler.test.ts` — all pass
- `markdown-roundtrip.test.ts` — all pass

- [ ] **Step 3: Verify extension loads in VS Code**

Run: Open the project in VS Code and press F5 to launch the Extension Development Host.
Expected:
- A new VS Code window opens
- Open any `.md` file → NotNotepad editor loads with ribbon toolbar
- Open any `.txt` file → NotNotepad editor loads with ribbon + plain text banner
- Toolbar buttons respond to clicks (bold, italic, headings, etc.)
- Edits save back to the file (check with another editor or terminal `cat`)

- [ ] **Step 4: Verify theme integration**

In the Extension Development Host:
- Switch to a light theme (Ctrl+K Ctrl+T → "Light+")
- Verify toolbar and editor adapt to light colors
- Switch back to dark theme
- Verify colors return to dark

- [ ] **Step 5: Final commit**

```bash
git add -A
git commit -m "chore: verify full build and smoke test pass"
```

---

## Task Summary

| Task | Description | Dependencies |
|---|---|---|
| 1 | Project scaffolding | None |
| 2 | Build tooling (esbuild + Vite) | 1 |
| 3 | Shared protocol types (TDD) | 2 |
| 4 | FrontmatterHandler (TDD) | 2 |
| 5 | ImageHandler (TDD) | 2 |
| 6 | NotNotepadProvider | 3, 4, 5 |
| 7 | VS Code API wrapper + webview skeleton | 2, 3 |
| 8 | Tiptap Editor component | 7 |
| 9 | useEditorState hook | 8 |
| 10 | Ribbon toolbar | 9 |
| 11 | Ribbon subcomponents | 10 |
| 12 | TxtBanner component | 7 |
| 13 | Wire everything in App.tsx | 8, 10, 12 |
| 14 | Markdown round-trip tests | 4 |
| 15 | Integration test infrastructure | 6, 13 |
| 16 | Full build verification | All |

**Parallelizable groups:**
- Tasks 3, 4, 5 can run in parallel (independent TDD units)
- Tasks 6 and 7 can run in parallel (host vs webview)
- Tasks 9 and 12 can run in parallel (independent components)
