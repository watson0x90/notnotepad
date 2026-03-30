import React, { useState, useEffect, useRef, useCallback } from 'react';
import type { Editor } from '@tiptap/react';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

const findPluginKey = new PluginKey('find-replace');

interface FindReplaceBarProps {
  editor: Editor;
  showReplace: boolean;
  onClose: () => void;
}

// Compute match positions in the ProseMirror document
function findMatchPositions(
  editor: Editor,
  searchTerm: string,
  caseSensitive: boolean,
  useRegex: boolean,
  wholeWord: boolean,
): Array<{ from: number; to: number }> {
  if (!searchTerm) return [];

  const matches: Array<{ from: number; to: number }> = [];

  // Walk through all text nodes and find matches
  editor.state.doc.descendants((node, pos) => {
    if (!node.isText || !node.text) return;

    const text = node.text;
    let regex: RegExp;

    try {
      if (useRegex) {
        regex = new RegExp(searchTerm, caseSensitive ? 'g' : 'gi');
      } else {
        const escaped = searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const pattern = wholeWord ? `\\b${escaped}\\b` : escaped;
        regex = new RegExp(pattern, caseSensitive ? 'g' : 'gi');
      }
    } catch {
      return; // Invalid regex
    }

    let match;
    while ((match = regex.exec(text)) !== null) {
      matches.push({
        from: pos + match.index,
        to: pos + match.index + match[0].length,
      });
      if (match.index === regex.lastIndex) regex.lastIndex++;
    }
  });

  return matches;
}

export default function FindReplaceBar({ editor, showReplace, onClose }: FindReplaceBarProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [replaceTerm, setReplaceTerm] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [useRegex, setUseRegex] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);
  const [matches, setMatches] = useState<Array<{ from: number; to: number }>>([]);
  const [currentMatchIndex, setCurrentMatchIndex] = useState(-1);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const pluginAddedRef = useRef(false);

  // Auto-fill with selected text when opening
  useEffect(() => {
    if (editor && !editor.state.selection.empty) {
      const { from, to } = editor.state.selection;
      const selectedText = editor.state.doc.textBetween(from, to);
      if (selectedText && selectedText.length < 200) {
        setSearchTerm(selectedText);
      }
    }
    searchInputRef.current?.focus();
    searchInputRef.current?.select();
  }, []);

  // Register/update the decoration plugin
  useEffect(() => {
    if (!editor || editor.isDestroyed) return;

    const newMatches = findMatchPositions(editor, searchTerm, caseSensitive, useRegex, wholeWord);
    setMatches(newMatches);

    // Adjust current match index
    if (newMatches.length === 0) {
      setCurrentMatchIndex(-1);
    } else if (currentMatchIndex >= newMatches.length) {
      setCurrentMatchIndex(0);
    } else if (currentMatchIndex === -1 && newMatches.length > 0) {
      // Find the closest match to the cursor
      const cursorPos = editor.state.selection.from;
      let closest = 0;
      let closestDist = Infinity;
      newMatches.forEach((m, i) => {
        const dist = Math.abs(m.from - cursorPos);
        if (dist < closestDist) {
          closestDist = dist;
          closest = i;
        }
      });
      setCurrentMatchIndex(closest);
    }

    // Add decorations (filter out any out-of-bounds positions)
    const docSize = editor.state.doc.content.size;
    const decorations = newMatches
      .filter(match => match.from >= 0 && match.to <= docSize && match.from < match.to)
      .map((match, index) => {
        const className = index === currentMatchIndex
          ? 'find-match find-match-current'
          : 'find-match';
        return Decoration.inline(match.from, match.to, { class: className });
      });

    // Use a plugin to provide decorations
    const plugin = new Plugin({
      key: findPluginKey,
      props: {
        decorations: () => DecorationSet.create(editor.state.doc, decorations),
      },
    });

    // Remove old plugin, add new one
    if (pluginAddedRef.current) {
      try {
        editor.unregisterPlugin(findPluginKey);
      } catch { /* plugin might not exist */ }
    }
    editor.registerPlugin(plugin);
    pluginAddedRef.current = true;

    return () => {
      // Don't clean up here — we clean up on close
    };
  }, [editor, searchTerm, caseSensitive, useRegex, wholeWord, currentMatchIndex]);

  // Clean up plugin on unmount
  useEffect(() => {
    return () => {
      if (editor && !editor.isDestroyed && pluginAddedRef.current) {
        try {
          editor.unregisterPlugin(findPluginKey);
        } catch { /* already removed */ }
        pluginAddedRef.current = false;
        // Force a view update to clear decorations
        editor.view.dispatch(editor.state.tr);
      }
    };
  }, [editor]);

  // Navigate to current match
  useEffect(() => {
    if (!editor || editor.isDestroyed || currentMatchIndex < 0 || currentMatchIndex >= matches.length) return;
    const match = matches[currentMatchIndex];
    if (!match) return;
    try {
      editor.chain().setTextSelection({ from: match.from, to: match.to }).scrollIntoView().run();
    } catch {
      // Position may be out of bounds if document changed
    }
  }, [currentMatchIndex, matches, editor]);

  const goToNext = useCallback(() => {
    if (matches.length === 0) return;
    setCurrentMatchIndex(prev => (prev + 1) % matches.length);
  }, [matches]);

  const goToPrev = useCallback(() => {
    if (matches.length === 0) return;
    setCurrentMatchIndex(prev => (prev - 1 + matches.length) % matches.length);
  }, [matches]);

  const replaceOne = useCallback(() => {
    if (!editor || matches.length === 0 || currentMatchIndex < 0) return;
    const match = matches[currentMatchIndex];
    if (!match) return;
    try {
      editor.chain().focus().insertContentAt({ from: match.from, to: match.to }, replaceTerm).run();
    } catch {
      // Position may be out of bounds
    }
  }, [editor, matches, currentMatchIndex, replaceTerm]);

  const replaceAll = useCallback(() => {
    if (!editor || matches.length === 0) return;
    // Replace from end to start to preserve positions
    const sortedMatches = [...matches].sort((a, b) => b.from - a.from);
    editor.chain().focus().command(({ tr }) => {
      for (const match of sortedMatches) {
        tr.insertText(replaceTerm, match.from, match.to);
      }
      return true;
    }).run();
  }, [editor, matches, replaceTerm]);

  const handleClose = useCallback(() => {
    // Clean up decorations
    if (editor && !editor.isDestroyed && pluginAddedRef.current) {
      try {
        editor.unregisterPlugin(findPluginKey);
      } catch { /* ok */ }
      pluginAddedRef.current = false;
      editor.view.dispatch(editor.state.tr);
    }
    onClose();
  }, [editor, onClose]);

  const regexValid = useCallback(() => {
    if (!useRegex || !searchTerm) return true;
    try { new RegExp(searchTerm); return true; } catch { return false; }
  }, [useRegex, searchTerm]);

  return (
    <div className="find-replace-bar">
      <div className="find-row">
        <div className="find-input-wrapper">
          <input
            ref={searchInputRef}
            type="text"
            className={`find-input ${searchTerm && matches.length === 0 ? 'no-matches' : ''}`}
            placeholder="Find"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') { handleClose(); return; }
              if (e.key === 'F3' && e.shiftKey) { e.preventDefault(); goToPrev(); return; }
              if (e.key === 'F3') { e.preventDefault(); goToNext(); return; }
              if (e.key === 'Enter' && e.shiftKey) { e.preventDefault(); goToPrev(); return; }
              if (e.key === 'Enter') { e.preventDefault(); goToNext(); return; }
            }}
          />
        </div>
        <span className="find-count">
          {searchTerm ? (matches.length > 0 ? `${currentMatchIndex + 1} of ${matches.length}` : 'No results') : ''}
        </span>
        <button className="find-btn" onClick={goToPrev} disabled={matches.length === 0} title="Previous Match (Shift+Enter)">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5"><polyline points="3,9 7,5 11,9"/></svg>
        </button>
        <button className="find-btn" onClick={goToNext} disabled={matches.length === 0} title="Next Match (Enter)">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5"><polyline points="3,5 7,9 11,5"/></svg>
        </button>
        <div className="find-toggles">
          <button className={`find-toggle ${caseSensitive ? 'active' : ''}`} onClick={() => setCaseSensitive(!caseSensitive)} title="Match Case">Aa</button>
          <button className={`find-toggle ${wholeWord ? 'active' : ''}`} onClick={() => setWholeWord(!wholeWord)} title="Match Whole Word">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.2"><text x="1" y="11" fontSize="9" fill="currentColor" stroke="none" fontWeight="bold">ab</text><line x1="0" y1="12.5" x2="4" y2="12.5"/><line x1="9" y1="12.5" x2="13" y2="12.5"/></svg>
          </button>
          <button className={`find-toggle ${useRegex ? 'active' : ''}`} onClick={() => setUseRegex(!useRegex)} title="Use Regular Expression">.*</button>
        </div>
        {!regexValid() && <span className="find-error">Invalid regex</span>}
        <button className="find-btn find-close" onClick={handleClose} title="Close (Escape)">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5"><line x1="3" y1="3" x2="11" y2="11"/><line x1="11" y1="3" x2="3" y2="11"/></svg>
        </button>
      </div>
      {showReplace && (
        <div className="find-row">
          <div className="find-input-wrapper">
            <input
              type="text"
              className="find-input"
              placeholder="Replace"
              value={replaceTerm}
              onChange={(e) => setReplaceTerm(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') replaceOne();
                if (e.key === 'Escape') handleClose();
              }}
            />
          </div>
          <button className="find-btn find-btn-text" onClick={replaceOne} disabled={matches.length === 0} title="Replace">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.2"><path d="M2 7h6"/><polyline points="6,4 9,7 6,10"/><path d="M9 3v8"/></svg>
          </button>
          <button className="find-btn find-btn-text" onClick={replaceAll} disabled={matches.length === 0} title="Replace All">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.2"><path d="M1 5h5"/><polyline points="4,2 7,5 4,8"/><path d="M1 9h5"/><polyline points="4,6 7,9 4,12"/><path d="M9 3v8"/></svg>
          </button>
        </div>
      )}
    </div>
  );
}
