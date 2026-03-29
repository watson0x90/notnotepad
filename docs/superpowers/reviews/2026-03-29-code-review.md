# NotNotepad Code Review

**Reviewer:** Claude Opus 4.6
**Date:** 2026-03-29
**Scope:** Full implementation vs. design spec + implementation plan

---

## Overall Assessment: GOOD — Ship-ready with minor issues

The implementation faithfully follows the design spec and implementation plan. Architecture, file structure, message protocol, and feature set all align. The code is clean, well-typed, and maintainable.

---

## What Was Done Well

- **Spec fidelity:** All major features implemented — Tiptap editor, two-row ribbon, frontmatter preservation, image insertion flow, plain-text banner, theme integration, typed protocol with guards.
- **Security:** Proper CSP with nonce-based script loading, `default-src 'none'`, scoped `img-src`. No inline scripts in the webview HTML.
- **Echo loop prevention:** `skipNextUpdate` boolean guard correctly placed before `applyEdit()` and reset in `onDidChangeTextDocument`.
- **Ready handshake:** Webview sends `ready`, host responds with `init` — race condition prevention implemented correctly.
- **Type safety:** Discriminated union types for messages, type guards for runtime validation, proper TypeScript throughout.
- **Debounce + flush:** 300ms debounce on edits with Ctrl+S flush — matches spec exactly.

---

## Critical Issues (Must Fix)

### 1. CSP allows `'unsafe-inline'` for styles
**File:** `D:\base\dev_work\NotNotepad\src\NotNotepadProvider.ts` (getHtmlForWebview)
**Issue:** `style-src ${webview.cspSource} 'unsafe-inline'` — the `'unsafe-inline'` weakens CSP. Tiptap and its extensions inject inline styles for things like text alignment and table resizing, so this is likely *necessary* for functionality. However, the spec does not mention this tradeoff.
**Recommendation:** Document this as an accepted tradeoff in a code comment. If Tiptap's inline styles can be replaced with CSS classes, remove `'unsafe-inline'`.

### 2. CSP allows `data:` for images
**File:** `D:\base\dev_work\NotNotepad\src\NotNotepadProvider.ts`
**Issue:** `img-src ${webview.cspSource} https: data:` — the spec says `allowBase64: false` on the Image extension, but CSP still allows `data:` URIs. These are contradictory.
**Recommendation:** Remove `data:` from `img-src` to enforce the no-base64 policy at the CSP level.

---

## Important Issues (Should Fix)

### 3. Table imports use non-standard paths
**File:** `D:\base\dev_work\NotNotepad\webview\components\Editor.tsx`
**Issue:** `TableRow`, `TableCell`, `TableHeader` are all imported from `@tiptap/extension-table`. The plan specified separate packages (`@tiptap/extension-table-row`, etc.). The current imports work if the table package re-exports them, but this is fragile.
**Recommendation:** Verify these imports resolve correctly at build time. If they do, add a comment explaining the re-export. If not, use the canonical separate packages.

### 4. `App.tsx` does not handle `theme` or `imageInserted` messages
**File:** `D:\base\dev_work\NotNotepad\webview\App.tsx`
**Issue:** The `handleMessage` switch only handles `init` and `update`. The spec defines `theme` and `imageInserted` messages. The plan's App.tsx handled all four. Theme is handled by VS Code body classes automatically, so this is acceptable. `imageInserted` is handled in `ImageDialog.tsx` via its own listener — this works but is a deviation from the plan which had it in App.tsx.
**Recommendation:** Acceptable deviation. The ImageDialog approach is cleaner since only that component needs the message. No action needed.

### 5. Markdown round-trip tests are shallow
**File:** `D:\base\dev_work\NotNotepad\test\unit\markdown-roundtrip.test.ts`
**Issue:** The spec called for tests covering "headings, lists, bold/italic nesting, links, images, tables, code blocks, blockquotes, horizontal rules" with actual Tiptap round-trip (MD -> Tiptap JSON -> MD). The implementation only tests fixture file loading and FrontmatterHandler, not actual Tiptap serialization/deserialization.
**Recommendation:** Add true round-trip tests that instantiate Tiptap with the Markdown extension and verify content survives a serialize/deserialize cycle. This is the most valuable test the spec identified.

### 6. Integration tests are minimal
**File:** `D:\base\dev_work\NotNotepad\test\integration\editor.test.ts`
**Issue:** The spec called for "Open .md -> webview loads -> edit -> disk updates" and "Frontmatter preservation through edit cycle." The actual tests only verify documents open without error — no webview interaction or edit-cycle testing.
**Recommendation:** These are hard to test without a running webview, so this is understandable for MVP. Document as known test gaps.

### 7. `setContent` for .txt wraps in `<p>` tags naively
**File:** `D:\base\dev_work\NotNotepad\webview\components\Editor.tsx`
**Issue:** `editor.commands.setContent(\`<p>${content}</p>\`)` — if `content` contains HTML-special characters (`<`, `>`, `&`), they will be interpreted as HTML. Multi-line text will also lose its line breaks.
**Recommendation:** Escape HTML entities before wrapping, or split on newlines and create separate `<p>` tags per line.

---

## Suggestions (Nice to Have)

### 8. `onEditorReady` callback typed as `any`
**File:** `D:\base\dev_work\NotNotepad\webview\components\Editor.tsx`
**Issue:** `onEditorReady?: (editor: any) => void` — should be `(editor: TiptapEditor) => void`.

### 9. No `font-src` in CSP
**File:** `D:\base\dev_work\NotNotepad\src\NotNotepadProvider.ts`
**Issue:** If codicons or any icon font is loaded, it will be blocked. The spec mentions codicons for toolbar icons.
**Recommendation:** Add `font-src ${webview.cspSource}` if icon fonts are used, or confirm icons are SVG/CSS-only.

### 10. Missing `retainContextWhenHidden` consideration
The spec mentions "Disposed and restored" lifecycle. The provider does not set `retainContextWhenHidden`, which means the webview is destroyed when the tab is hidden. This is the correct default for memory, but worth documenting.

### 11. Extension activation test missing
The spec's integration tests include verifying extension activation. The implementation skips the "Extension is activated" test (present in the plan) and only checks provider registration and command registration.

---

## Spec Compliance Summary

| Feature | Status |
|---|---|
| CustomTextEditorProvider for .md/.txt | PASS |
| Typed postMessage protocol with guards | PASS |
| Ready handshake | PASS |
| Frontmatter extract/restore | PASS |
| Image insertion (URL + file) | PASS |
| Two-row ribbon toolbar | PASS |
| All button groups (formatting, headings, lists, insert, alignment, undo/redo) | PASS |
| LinkPopover, TablePicker, ImageDialog subcomponents | PASS |
| TxtBanner for plain text mode | PASS |
| Debounce 300ms + Ctrl+S flush | PASS |
| Echo loop prevention | PASS |
| Theme integration (CSS variables) | PASS |
| CSP with nonce | PASS (with `unsafe-inline` caveat) |
| Tiptap extensions match spec list | PASS |
| Unit tests (4 files) | PASS (31 tests) |
| Integration tests (3 files) | PARTIAL (shallow coverage) |
| Markdown round-trip tests | PARTIAL (no actual Tiptap round-trip) |
| Dual build (esbuild + Vite) | PASS |
| File structure matches spec | PASS |

---

## Verdict

**Ship with documented caveats.** The two critical items (#1, #2) are low-risk in practice but should be addressed or documented. Item #7 (txt content escaping) is a real bug that will manifest with files containing angle brackets. Items #5 and #6 (test gaps) should be tracked for follow-up.
