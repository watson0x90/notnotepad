# NotNotepad -- Comprehensive Code Review

**Date:** 2026-03-29
**Reviewer:** Claude Opus 4.6 (1M context)
**Scope:** Full end-to-end review of all source files
**Focus:** Data loss, runtime crashes, state synchronization, performance, security

---

## Executive Summary

The NotNotepad extension is well-architected with clean separation between the extension host and the webview. The recent content-loss fix for view mode switching was correctly implemented using refs to avoid stale closures. However, I have identified **3 critical**, **6 important**, and **8 minor** issues across the codebase. The most severe relate to data loss during split-mode editing and a race condition in the `skipUpdateCount` mechanism.

---

## CRITICAL Findings

### C1. Split-mode `handleSourceChange` fires on every keystroke with no debounce -- performance and data thrashing

**Severity:** CRITICAL
**File:** `webview/App.tsx:95-108`
**What's wrong:**

`handleSourceChange` calls `handleEdit(newSource)` (which posts an `edit` message to the extension host) AND calls `editor.commands.setContent()` on **every single keystroke** in the source textarea. This means:

1. Every keystroke triggers a full `WorkspaceEdit.replace()` of the entire document on the extension host.
2. Every keystroke re-parses and re-renders the entire Tiptap document in the rich editor.
3. For a 10,000-character document, typing at 60 WPM generates ~5 full document replacements per second, each involving serialization, postMessage IPC, and a full ProseMirror transaction.

This will cause severe lag on documents over a few KB and can cause the editor to become unresponsive. It also triggers `onDidChangeTextDocument` on the host side, and while `skipUpdateCount` handles the echo, the sheer volume of edits creates unnecessary churn.

**Concrete fix:**

```tsx
const handleSourceChange = useCallback((newSource: string) => {
  setSourceContent(newSource);

  // Debounce the save to disk
  if (sourceDebounceRef.current) {
    clearTimeout(sourceDebounceRef.current);
  }
  sourceDebounceRef.current = setTimeout(() => {
    handleEdit(newSource);
  }, 300);

  // Debounce the rich editor sync separately (heavier operation)
  if (richSyncRef.current) {
    clearTimeout(richSyncRef.current);
  }
  richSyncRef.current = setTimeout(() => {
    const editor = editorRef.current;
    if (editor && !editor.isDestroyed) {
      if (fileTypeRef.current === 'md') {
        editor.commands.setContent(newSource, { contentType: 'markdown' });
      } else {
        editor.commands.setContent(newSource || '<p></p>');
      }
    }
  }, 500); // Longer debounce for rich sync since it's expensive
}, [handleEdit]);
```

Also add a flush-on-unmount for the source debounce timer, similar to what `Editor.tsx` already does.

---

### C2. Split mode creates a SECOND Editor instance, destroying Tiptap state

**Severity:** CRITICAL
**File:** `webview/App.tsx:146-161` vs `webview/App.tsx:163-174`

**What's wrong:**

When `viewMode === 'split'`, the JSX renders:
```tsx
{viewMode === 'split' ? (
  <div className="split-view">
    <SourceEditor ... />
    <Editor content={content} ... />   // <-- NEW Editor instance
  </div>
) : (
  <>
    <div style={{ display: showRichEditor ? 'flex' : 'none' }}>
      <Editor content={content} ... />  // <-- ORIGINAL Editor instance
    </div>
    ...
  </>
)}
```

The ternary operator means when switching to split mode, the **original** `<Editor>` component is **unmounted** (triggering its debounce flush) and a **brand new** `<Editor>` is mounted inside `split-view`. This new editor:
- Creates a fresh Tiptap instance (losing undo history)
- Has a fresh `debounceTimer` ref
- Calls `onEditorReady(editor)` with the new instance

When switching back from split to rich, the split Editor unmounts (flush fires) and the non-split Editor remounts -- again losing undo history. The comment on line 124 says "Editor is ALWAYS mounted to preserve Tiptap state" but the ternary on line 146 contradicts this.

**Concrete fix:**

Always render a single `<Editor>` outside the conditional, and only vary the layout wrapper:

```tsx
{/* Source editor -- only mounted when needed */}
{showSourceEditor && (
  <div className={viewMode === 'split' ? 'split-source-pane' : 'source-full'}>
    <SourceEditor content={sourceContent} onChange={handleSourceChange} />
  </div>
)}
{viewMode === 'split' && <div className="split-divider" />}

{/* Rich editor -- ALWAYS the same instance */}
<div style={{
  display: showRichEditor ? 'flex' : 'none',
  flex: 1,
  overflow: 'hidden',
}}>
  <Editor
    content={content}
    fileType={fileType}
    baseUri={baseUri}
    showInvisible={showInvisible}
    onEdit={handleEdit}
    onEditorReady={setEditorInstance}
  />
</div>
```

Wrap the whole content area in a flex container that switches between row (split) and column (single) layout.

---

### C3. Race condition: `skipUpdateCount` can desynchronize with multiple editors on the same document

**Severity:** CRITICAL
**File:** `src/NotNotepadProvider.ts:46,92,201-203`

**What's wrong:**

The provider declares `supportsMultipleEditorsPerDocument: true` (line 19). Each editor panel has its own `skipUpdateCount` local variable. When Editor A sends an edit:

1. Editor A's handler increments `skipUpdateCount` to 1 and calls `applyEdit`.
2. `onDidChangeTextDocument` fires for **both** Editor A and Editor B.
3. Editor A's listener sees `skipUpdateCount > 0`, decrements to 0, and skips -- correct.
4. Editor B's listener sees **its own** `skipUpdateCount === 0`, so it sends the content as an `update` back to its webview.
5. Editor B's webview receives `update`, sets content, triggers `setContent` in Tiptap.
6. Tiptap fires `onUpdate`, which is NOT an external update (since `isExternalUpdate` was not set by this path for rich-mode edits), so it debounces and sends the content back as an `edit` message.
7. This creates an **echo loop** that eventually converges but causes flicker and potential content corruption if both editors are being actively edited.

Additionally, `applyEdit` is async but `skipUpdateCount++` happens before the await. If `onDidChangeTextDocument` fires synchronously during `applyEdit` (which it can in VS Code), the count is correct. But if a second edit arrives before the first `applyEdit` resolves, the count can become incorrect.

**Concrete fix:**

Use a shared state mechanism per document rather than per-panel:

```typescript
// At class level:
private documentState = new Map<string, { skipCount: number }>();

// In resolveCustomTextEditor:
const docKey = document.uri.toString();
if (!this.documentState.has(docKey)) {
  this.documentState.set(docKey, { skipCount: 0 });
}
const shared = this.documentState.get(docKey)!;

// Use shared.skipCount instead of local skipUpdateCount
// Clean up in onDidDispose
```

For the echo-loop in Editor B's webview: the `lastExternalContent` ref comparison in `Editor.tsx:157` should prevent the echo because the content coming in via `update` should match what the editor already has. However, this relies on exact string matching of markdown round-tripped through Tiptap, which is not guaranteed (whitespace normalization, etc). A safer approach is to add a sequence number or "edit source" flag to the protocol.

---

## IMPORTANT Findings

### I1. Editor.tsx `onUpdate` closure captures stale `fileType` and `onEdit`

**Severity:** IMPORTANT
**File:** `webview/components/Editor.tsx:126-142`

**What's wrong:**

The `onUpdate` callback passed to `useEditor` captures `fileType` and `onEdit` from the initial render. Tiptap's `useEditor` does NOT re-create the editor when these props change. If `fileType` were ever to change (unlikely but architecturally possible), the `onUpdate` handler would still use the old value.

More importantly, the debounced timeout at line 136-141 captures `fileType` and `onEdit` at the time the timeout was scheduled, not when it fires. If `onEdit` changes between scheduling and firing (it does not currently because it has `[]` deps, but this is fragile).

**Concrete fix:**

Use refs for values accessed inside `onUpdate`, consistent with the pattern already used in `App.tsx`:

```tsx
const fileTypeRef = useRef(fileType);
const onEditRef = useRef(onEdit);
useEffect(() => { fileTypeRef.current = fileType; }, [fileType]);
useEffect(() => { onEditRef.current = onEdit; }, [onEdit]);
```

Then reference `fileTypeRef.current` and `onEditRef.current` inside `onUpdate` and the debounce timeout.

---

### I2. No debounce flush when webview/tab is closed during source-mode editing

**Severity:** IMPORTANT
**File:** `webview/App.tsx:95-108`, `webview/components/SourceEditor.tsx`

**What's wrong:**

When the user is editing in source mode and closes the tab:
- The `Editor.tsx` component has an unmount flush (lines 186-197) for its debounce timer -- good.
- But `handleSourceChange` in `App.tsx` calls `handleEdit` synchronously on every keystroke (no debounce currently -- see C1), so there is no pending data to lose... **unless** C1's fix adds a debounce.

After fixing C1 to add debouncing, you MUST also add a corresponding flush-on-unmount:

```tsx
useEffect(() => {
  return () => {
    if (sourceDebounceRef.current) {
      clearTimeout(sourceDebounceRef.current);
      // Flush the latest sourceContent to disk
      const editor = editorRef.current;
      if (editor && !editor.isDestroyed) {
        handleEdit(sourceContentRef.current);
      }
    }
  };
}, [handleEdit]);
```

Without this, fixing C1 would **introduce** a new data loss scenario.

---

### I3. `handleViewModeChange` from split-to-rich does not save the rich editor's current state

**Severity:** IMPORTANT
**File:** `webview/App.tsx:78-93`

**What's wrong:**

When switching from `split` to `rich` mode, `handleViewModeChange` does:
- `if (newMode === 'rich')`: reads `sourceContent` via functional update and pushes it into the editor via `requestAnimationFrame`.

But in split mode, the user might have been editing in the **rich editor** (not the source editor). The rich editor's content may differ from `sourceContent` if:
1. The user typed in the rich editor (which does NOT update `sourceContent`).
2. The rich editor's `onUpdate` debounce sent an `edit` to the host, but `sourceContent` state was never updated.

So switching split -> rich would overwrite the rich editor's current content with the **stale** `sourceContent`.

**Concrete fix:**

When leaving split mode, do NOT overwrite the editor. The editor already has the latest content. Only push sourceContent into the editor when leaving **source-only** mode (where the editor was hidden and thus stale):

```tsx
const handleViewModeChange = useCallback((newMode: 'rich' | 'source' | 'split') => {
  const oldMode = viewModeRef.current; // Need a ref for this

  if (newMode === 'source' || newMode === 'split') {
    setSourceContent(getEditorContent());
  }

  // Only push source -> rich when leaving source-only mode
  if (newMode === 'rich' && oldMode === 'source') {
    setSourceContent(prev => {
      requestAnimationFrame(() => setEditorContent(prev));
      return prev;
    });
  }
  // When leaving split -> rich, the editor already has current content.
  // Do nothing special.

  setViewMode(newMode);
}, [getEditorContent, setEditorContent]);
```

---

### I4. `baseExtensions` array is created at module scope -- shared across all Editor instances

**Severity:** IMPORTANT
**File:** `webview/components/Editor.tsx:49-97`

**What's wrong:**

`baseExtensions` is a module-level constant array. Tiptap extensions can carry internal state. If split mode creates two Editor instances (per C2), both would receive the **same extension objects**. Some extensions (like Suggestion-based ones) attach ProseMirror plugins with specific editor references. Sharing these across two editors will cause undefined behavior -- the plugin would reference the wrong editor instance.

Even after fixing C2 to use a single Editor, this is a latent bug waiting to happen.

**Concrete fix:**

Move extension creation into a factory function or into the component body:

```tsx
function createExtensions(fileType: 'md' | 'txt') {
  const base = [
    StarterKit.configure({ heading: { levels: [1, 2, 3, 4] }, codeBlock: false }),
    // ... all extensions
  ];
  if (fileType === 'md') {
    base.push(Markdown.configure({ html: false, transformPastedText: true, transformCopiedText: true }));
  }
  return base;
}
```

Note: `useEditor` may re-create the editor if the extensions array reference changes on every render. Use `useMemo` with `[fileType]` as dependency if performance is a concern.

---

### I5. `update` messages in source/split mode are silently ignored

**Severity:** IMPORTANT
**File:** `webview/App.tsx:31-51`

**What's wrong:**

When the extension host sends an `update` message (external file change), `App.tsx` does `setContent(msg.content)`. This updates the `content` state, which flows into the `Editor` component's `content` prop. The `Editor` component compares against `lastExternalContent.current` and updates if different -- good for rich mode.

But in **source mode**, the `SourceEditor` receives `sourceContent` (not `content`). The `sourceContent` state is a snapshot taken when entering source mode and is never updated by external changes. So if another process modifies the file while the user is in source mode, the source editor shows **stale content** and the next save will **overwrite the external change**.

**Concrete fix:**

Handle `update` messages differently based on the current view mode:

```tsx
case 'update':
  setContent(msg.content);
  // Also update sourceContent if in source or split mode
  if (viewModeRef.current === 'source' || viewModeRef.current === 'split') {
    setSourceContent(msg.content);
  }
  break;
```

This requires a `viewModeRef` (similar to the existing `fileTypeRef` pattern).

---

### I6. `@tiptap/extension-details` is in `package.json` but never imported

**Severity:** IMPORTANT
**File:** `package.json` (dependency: `@tiptap/extension-details`)

**What's wrong:**

The Details extension (`@tiptap/extension-details: ^3.21.0`) is listed as a dependency in `package.json` but is not imported or used anywhere in the codebase (confirmed via grep). This adds unnecessary bundle size and download time.

**Concrete fix:**

Either:
- Remove `@tiptap/extension-details` from `package.json` dependencies, OR
- Import and register it in `Editor.tsx` if collapsible sections are a desired feature.

---

## MINOR Findings

### M1. `imageNodeView.tsx` uses a mutable module-level global for `_baseUri`

**Severity:** MINOR
**File:** `webview/extensions/imageNodeView.tsx`

**What's wrong:**

`_baseUri` is a module-level `let` variable set by `setImageBaseUri()`. In the (unlikely) scenario of multiple webview panels in the same extension host, this would be shared. Since each panel runs in its own webview/iframe, this is not actually a problem -- but the pattern is fragile and makes testing harder.

**Concrete fix:** Pass `baseUri` via Tiptap extension storage or via the editor's `options.editorProps` rather than a global.

---

### M2. `textToHtml` does not handle tab characters

**Severity:** MINOR
**File:** `webview/lib/textToHtml.ts`

**What's wrong:**

The function escapes `&`, `<`, `>` and splits on `\n`, but does not handle tab characters. Tabs in `.txt` files would be rendered as collapsed whitespace in the HTML `<p>` tags.

**Concrete fix:**

Add `.replace(/\t/g, '&emsp;')` or use `white-space: pre-wrap` on the paragraph styles for txt mode.

---

### M3. `FileBrowserPopup` listens for ALL `fileList` messages regardless of directory

**Severity:** MINOR
**File:** `webview/components/FileBrowserPopup.tsx`

**What's wrong:**

The message listener accepts any `fileList` message and replaces the current file list. If two directory browse requests are in flight (user types fast, changing directories), responses could arrive out of order, showing files from the wrong directory.

**Concrete fix:**

Compare `event.data.directory` against the currently expected directory before applying:

```tsx
if (event.data.type === 'fileList' && event.data.directory === currentDir) {
  setFiles(event.data.files);
  setSelectedIndex(0);
}
```

---

### M4. LinkPopover and TablePicker click-outside handlers fire on the toggle button itself

**Severity:** MINOR
**File:** `webview/components/LinkPopover.tsx`, `webview/components/TablePicker.tsx`

**What's wrong:**

Both components register a `mousedown` handler on `document` to detect clicks outside the popover. But when the user clicks the Ribbon button that toggles the popover, the click propagates to the document handler, which calls `onClose()`. Then the Ribbon's `onClick` toggles the state back to open. This can cause a flicker where the popover closes and immediately reopens.

**Concrete fix:**

Stop propagation on the toggle button click, or use a small delay in the outside-click handler, or check if the click target is the toggle button.

---

### M5. CSP allows `https:` for `img-src` -- overly broad

**Severity:** MINOR (Security)
**File:** `src/NotNotepadProvider.ts:252`

**What's wrong:**

The CSP `img-src` directive includes `https:` which allows loading images from any HTTPS origin. While this is needed for markdown documents that reference external images, it does mean a malicious markdown file could trigger image loads to arbitrary servers (potential tracking/SSRF-adjacent via image beacons).

This is a conscious trade-off for a text editor, but worth documenting. A stricter approach would require a user consent prompt before loading external images.

**Recommendation:** Document this as an accepted risk. Optionally add a setting to disable external image loading.

---

### M6. Unused `@tiptap/extension-file-handler` dependency

**Severity:** MINOR
**File:** `package.json`

**What's wrong:**

`@tiptap/extension-file-handler` is in dependencies but not imported anywhere. Similar to I6 with Details.

**Concrete fix:** Remove from `package.json` or implement file drop handling.

---

### M7. `useEditorState` hook creates a new function on every `updateState` call

**Severity:** MINOR (Performance)
**File:** `webview/hooks/useEditorState.ts`

**What's wrong:**

The `updateState` callback is wrapped in `useCallback` with `[editor]` dependency, which is correct. The `requestAnimationFrame` coalescing and `statesEqual` comparison are both good optimizations. However, the `statesEqual` function compares `heading` objects with `===` first, then falls through to `.level` comparison, which correctly handles the reference inequality case.

No actual bug -- this is well-implemented. Noting it as reviewed and approved.

---

### M8. Test coverage is minimal

**Severity:** MINOR
**File:** `test/unit/*.test.ts`, `test/integration/*.ts`

**What's wrong:**

Unit tests cover only `FrontmatterHandler`, `protocol` type guards, and `ImageHandler`. There are no tests for:
- `textToHtml` conversion
- `useEditorState` hook behavior
- View mode switching logic in `App.tsx`
- `SourceEditor` controlled component behavior

Integration tests cover only extension activation and command registration.

**Recommendation:** Add tests for `textToHtml`, and consider adding component tests for view mode switching logic (the most bug-prone area of the app).

---

## Positive Observations

1. **Ref pattern for stale closures:** The `editorRef` / `fileTypeRef` pattern in `App.tsx` is correctly implemented and avoids the classic stale closure bug that plagues React + imperative library integrations.

2. **Debounce flush on unmount:** `Editor.tsx` lines 186-197 correctly flush pending debounced edits on unmount, preventing data loss during tab close.

3. **Ctrl+S flush:** The keydown handler in `Editor.tsx` lines 168-184 correctly clears the debounce timer and immediately saves, which is the expected user behavior.

4. **`lastExternalContent` comparison:** Using a ref to track the last external content (rather than re-serializing the editor) avoids the infinite loop that plagued an earlier version.

5. **CSP is reasonable:** The CSP correctly uses nonce-based script loading, restricts default-src to 'none', and adds `data:` for font-src (needed by KaTeX) and img-src (needed for inline data URIs).

6. **Extension host cleanup:** All disposables (message listener, change listener, theme listener) are properly disposed in `onDidDispose`.

7. **Type-safe protocol:** The `isExtensionMessage` / `isWebviewMessage` runtime validators with discriminated union types provide defense-in-depth against malformed messages.

8. **Suggestion PluginKey uniqueness:** Both `FileBrowserExtension` and `SlashCommandExtension` use distinct `PluginKey` names (`'fileBrowserSuggestion'` and `'slashCommandSuggestion'`), correctly avoiding the multiple-Suggestion-plugin conflict.

---

## Priority Order for Fixes

| # | ID | Severity | Effort | Description |
|---|-----|----------|--------|-------------|
| 1 | C2 | CRITICAL | Medium | Split mode creates second Editor, losing undo history |
| 2 | C1 | CRITICAL | Low | Source editor fires on every keystroke without debounce |
| 3 | I3 | IMPORTANT | Low | Split-to-rich overwrites rich editor with stale sourceContent |
| 4 | I5 | IMPORTANT | Low | External file changes ignored in source/split mode |
| 5 | C3 | CRITICAL | Medium | skipUpdateCount race with multiple editors |
| 6 | I1 | IMPORTANT | Low | Stale closure in Editor onUpdate |
| 7 | I2 | IMPORTANT | Low | No flush-on-unmount for source debounce (after C1 fix) |
| 8 | I4 | IMPORTANT | Medium | Shared extension instances across editors |
| 9 | I6 | IMPORTANT | Trivial | Unused extension-details dependency |
| 10 | M1-M8 | MINOR | Various | See individual findings above |

---

## Files Reviewed

### Extension Host
- `src/extension.ts` -- Clean, no issues
- `src/NotNotepadProvider.ts` -- C3
- `src/FrontmatterHandler.ts` -- Clean, well-tested
- `src/ImageHandler.ts` -- Clean, well-tested
- `src/shared/protocol.ts` -- Clean, good type guards

### Webview Components
- `webview/App.tsx` -- C1, C2, I3, I5
- `webview/components/Editor.tsx` -- I1, I4
- `webview/components/SourceEditor.tsx` -- Clean (simple controlled component)
- `webview/components/Ribbon.tsx` -- Clean
- `webview/components/BubbleToolbar.tsx` -- Clean
- `webview/components/ImageDialog.tsx` -- Clean
- `webview/components/SlashCommandPopup.tsx` -- Clean
- `webview/components/FileBrowserPopup.tsx` -- M3
- `webview/components/LinkPopover.tsx` -- M4
- `webview/components/TablePicker.tsx` -- M4
- `webview/components/TxtBanner.tsx` -- Clean
- `webview/components/EmojiPicker.tsx` -- Clean
- `webview/components/StatusBar.tsx` -- Clean

### Hooks
- `webview/hooks/useEditorState.ts` -- Clean, well-optimized

### Extensions
- `webview/extensions/fileBrowserExtension.ts` -- Clean
- `webview/extensions/fileBrowserSuggestion.ts` -- Clean
- `webview/extensions/slashCommandExtension.ts` -- Clean
- `webview/extensions/slashCommandSuggestion.ts` -- Clean
- `webview/extensions/imageNodeView.tsx` -- M1

### Lib
- `webview/lib/vscodeApi.ts` -- Clean
- `webview/lib/textToHtml.ts` -- M2

### Styles
- `webview/styles/editor.css` -- Clean
- `webview/styles/ribbon.css` -- Clean

### Config
- `package.json` -- I6, M6
- `esbuild.js` -- Clean
- `vite.config.ts` -- Clean
- `vitest.config.ts` -- Clean
- `tsconfig.json` / `tsconfig.web.json` -- Clean

### Tests
- `test/unit/frontmatter.test.ts` -- Good coverage
- `test/unit/protocol.test.ts` -- Good coverage
- `test/unit/imageHandler.test.ts` -- Good coverage
- `test/integration/*` -- Minimal but functional
