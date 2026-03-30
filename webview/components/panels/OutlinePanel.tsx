import React, { useState, useEffect, useCallback } from 'react';
import type { Editor } from '@tiptap/react';

interface HeadingItem {
  level: number;
  text: string;
  pos: number;
}

interface OutlinePanelProps {
  editor: Editor;
  visible: boolean;
}

export default function OutlinePanel({ editor, visible }: OutlinePanelProps) {
  const [headings, setHeadings] = useState<HeadingItem[]>([]);

  const updateHeadings = useCallback(() => {
    if (!editor || editor.isDestroyed) return;
    const items: HeadingItem[] = [];
    editor.state.doc.descendants((node, pos) => {
      if (node.type.name === 'heading') {
        items.push({
          level: node.attrs.level,
          text: node.textContent,
          pos,
        });
      }
    });
    setHeadings(items);
  }, [editor]);

  useEffect(() => {
    if (!editor) return;
    editor.on('update', updateHeadings);
    updateHeadings();
    return () => { editor.off('update', updateHeadings); };
  }, [editor, updateHeadings]);

  const scrollToHeading = (pos: number) => {
    editor.chain().focus().setTextSelection(pos + 1).scrollIntoView().run();
  };

  if (!visible) return null;

  return (
    <div className="outline-panel">
      <div className="outline-header">Outline</div>
      {headings.length === 0 ? (
        <div className="outline-empty">No headings found</div>
      ) : (
        <div className="outline-list">
          {headings.map((h, i) => (
            <button
              key={`${h.pos}-${i}`}
              className={`outline-item outline-level-${h.level}`}
              onClick={() => scrollToHeading(h.pos)}
              title={h.text}
            >
              {h.text || '(empty heading)'}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
