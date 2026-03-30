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
    const search = caseSensitive ? searchTerm : searchTerm.toLowerCase();
    const content = caseSensitive ? text : text.toLowerCase();
    const matches: number[] = [];
    let pos = 0;

    while (true) {
      const idx = content.indexOf(search, pos);
      if (idx === -1) break;
      matches.push(idx);
      pos = idx + 1;
    }

    setMatchCount(matches.length);
    return matches;
  }, [editor, searchTerm, caseSensitive]);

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
      editor
        .chain()
        .focus()
        .setTextSelection({ from: startPos, to: startPos + searchTerm.length })
        .scrollIntoView()
        .run();
    }
  }, [editor, searchTerm, findMatches]);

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

    const { doc, tr } = editor.state;
    const search = caseSensitive ? searchTerm : searchTerm.toLowerCase();
    const matches: { from: number; to: number }[] = [];

    // Collect all match positions in ProseMirror coordinates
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
