import React, { useState, useEffect, useRef, useCallback } from 'react';
import type { Editor } from '@tiptap/react';

interface FindReplaceBarProps {
  editor: Editor;
  showReplace: boolean;
  onClose: () => void;
}

export default function FindReplaceBar({ editor, showReplace, onClose }: FindReplaceBarProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [replaceTerm, setReplaceTerm] = useState('');
  const [matchCount, setMatchCount] = useState(0);
  const [currentMatch, setCurrentMatch] = useState(0);
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [useRegex, setUseRegex] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    searchInputRef.current?.focus();
  }, []);

  // Search through document text and return text-offset positions of matches
  const findMatches = useCallback((): number[] => {
    if (!editor || !searchTerm) {
      setMatchCount(0);
      setCurrentMatch(0);
      return [];
    }

    const text = editor.state.doc.textContent;
    const matches: number[] = [];

    if (useRegex) {
      try {
        const flags = caseSensitive ? 'g' : 'gi';
        const regex = new RegExp(searchTerm, flags);
        let match;
        while ((match = regex.exec(text)) !== null) {
          matches.push(match.index);
          if (match.index === regex.lastIndex) regex.lastIndex++; // prevent infinite loop on zero-width
        }
      } catch {
        // Invalid regex — show 0 matches, don't crash
        setMatchCount(0);
        setCurrentMatch(0);
        return [];
      }
    } else if (wholeWord) {
      const escaped = searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`\\b${escaped}\\b`, caseSensitive ? 'g' : 'gi');
      let match;
      while ((match = regex.exec(text)) !== null) {
        matches.push(match.index);
      }
    } else {
      const search = caseSensitive ? searchTerm : searchTerm.toLowerCase();
      const content = caseSensitive ? text : text.toLowerCase();
      let pos = 0;
      while (true) {
        const idx = content.indexOf(search, pos);
        if (idx === -1) break;
        matches.push(idx);
        pos = idx + 1;
      }
    }

    setMatchCount(matches.length);
    return matches;
  }, [editor, searchTerm, caseSensitive, useRegex, wholeWord]);

  useEffect(() => {
    findMatches();
  }, [findMatches]);

  const goToMatch = useCallback((index: number) => {
    if (!editor || !searchTerm) return;

    const matches = findMatches();
    if (matches.length === 0) return;

    const matchIdx = ((index % matches.length) + matches.length) % matches.length;
    setCurrentMatch(matchIdx);

    // Map text offset to ProseMirror position
    const textOffset = matches[matchIdx];
    let charCount = 0;
    let startPos = 0;
    let found = false;

    editor.state.doc.descendants((node, pos) => {
      if (found) return false;
      if (node.isText && node.text) {
        if (charCount + node.text.length > textOffset) {
          startPos = pos + (textOffset - charCount);
          found = true;
          return false;
        }
        charCount += node.text.length;
      }
      return true;
    });

    if (found) {
      // Determine match length (for regex, re-run to find actual match length)
      let matchLength = searchTerm.length;
      if (useRegex) {
        try {
          const flags = caseSensitive ? '' : 'i';
          const regex = new RegExp(searchTerm, flags);
          const text = editor.state.doc.textContent;
          const m = regex.exec(text.slice(textOffset));
          if (m) matchLength = m[0].length;
        } catch { /* use searchTerm.length as fallback */ }
      }

      editor
        .chain()
        .focus()
        .setTextSelection({ from: startPos, to: startPos + matchLength })
        .scrollIntoView()
        .run();
    }
  }, [editor, searchTerm, findMatches, useRegex, caseSensitive]);

  const findNext = () => goToMatch(currentMatch + 1);
  const findPrev = () => goToMatch(currentMatch - 1);

  const replaceOne = () => {
    if (!editor || !searchTerm || matchCount === 0) return;
    const { from, to } = editor.state.selection;
    const selectedText = editor.state.doc.textBetween(from, to);
    const compareTerm = caseSensitive ? searchTerm : searchTerm.toLowerCase();
    const compareSelected = caseSensitive ? selectedText : selectedText.toLowerCase();

    if (compareSelected === compareTerm) {
      editor.chain().focus().insertContentAt({ from, to }, replaceTerm).run();
      findNext();
    } else {
      findNext();
    }
  };

  const replaceAll = () => {
    if (!editor || !searchTerm) return;

    if (useRegex || wholeWord) {
      // For regex and whole-word, use string-level replacement then set content
      const text = editor.state.doc.textContent;
      let newText: string;

      if (useRegex) {
        try {
          const flags = caseSensitive ? 'g' : 'gi';
          const regex = new RegExp(searchTerm, flags);
          newText = text.replace(regex, replaceTerm);
        } catch {
          return; // Invalid regex
        }
      } else {
        // wholeWord
        const escaped = searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(`\\b${escaped}\\b`, caseSensitive ? 'g' : 'gi');
        newText = text.replace(regex, replaceTerm);
      }

      editor.commands.setContent(newText);
    } else {
      // Original ProseMirror-aware replace for plain text
      const { doc, tr } = editor.state;
      const search = caseSensitive ? searchTerm : searchTerm.toLowerCase();
      const matches: { from: number; to: number }[] = [];

      let charCount = 0;
      doc.descendants((node, pos) => {
        if (node.isText && node.text) {
          const text = caseSensitive ? node.text : node.text.toLowerCase();
          let idx = 0;
          while (true) {
            const found = text.indexOf(search, idx);
            if (found === -1) break;
            matches.push({ from: pos + found, to: pos + found + searchTerm.length });
            idx = found + 1;
          }
          charCount += node.text.length;
        }
        return true;
      });

      // Replace backwards to preserve positions
      for (let i = matches.length - 1; i >= 0; i--) {
        tr.replaceWith(matches[i].from, matches[i].to, replaceTerm ? editor.state.schema.text(replaceTerm) : editor.state.schema.text(''));
      }

      if (matches.length > 0) {
        editor.view.dispatch(tr);
      }
    }

    setMatchCount(0);
    setCurrentMatch(0);
  };

  return (
    <div className="find-replace-bar">
      <div className="find-row">
        <input
          ref={searchInputRef}
          type="text"
          className="find-input"
          placeholder="Find..."
          value={searchTerm}
          onChange={(e) => { setSearchTerm(e.target.value); setCurrentMatch(0); }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.shiftKey ? findPrev() : findNext();
            }
            if (e.key === 'Escape') onClose();
          }}
        />
        <span className="find-count">
          {searchTerm ? `${matchCount > 0 ? currentMatch + 1 : 0} of ${matchCount}` : ''}
        </span>
        <button className="find-btn" onClick={findPrev} title="Previous (Shift+Enter)">&#9650;</button>
        <button className="find-btn" onClick={findNext} title="Next (Enter)">&#9660;</button>
        <button
          className={`find-btn ${caseSensitive ? 'active' : ''}`}
          onClick={() => setCaseSensitive(!caseSensitive)}
          title="Case Sensitive"
        >Aa</button>
        <button
          className={`find-btn ${useRegex ? 'active' : ''}`}
          onClick={() => setUseRegex(!useRegex)}
          title="Use Regular Expression"
        >.*</button>
        <button
          className={`find-btn ${wholeWord ? 'active' : ''}`}
          onClick={() => setWholeWord(!wholeWord)}
          title="Match Whole Word"
        >ab</button>
        {useRegex && searchTerm && (() => {
          try { new RegExp(searchTerm); return null; }
          catch { return <span className="find-error">Invalid regex</span>; }
        })()}
        <button className="find-btn find-close" onClick={onClose} title="Close (Escape)">&#10005;</button>
      </div>
      {showReplace && (
        <div className="find-row">
          <input
            type="text"
            className="find-input"
            placeholder="Replace..."
            value={replaceTerm}
            onChange={(e) => setReplaceTerm(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') replaceOne();
              if (e.key === 'Escape') onClose();
            }}
          />
          <button className="find-btn" onClick={replaceOne} title="Replace">Replace</button>
          <button className="find-btn" onClick={replaceAll} title="Replace All">All</button>
        </div>
      )}
    </div>
  );
}
