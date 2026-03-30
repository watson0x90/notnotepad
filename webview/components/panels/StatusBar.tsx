import React, { useState, useEffect } from 'react';
import type { Editor } from '@tiptap/react';

interface StatusBarProps {
  editor: Editor | null;
  fontSize?: number;
}

function StatusBar({ editor, fontSize }: StatusBarProps) {
  const [words, setWords] = useState(0);
  const [chars, setChars] = useState(0);

  useEffect(() => {
    if (!editor || editor.isDestroyed) return;

    const update = () => {
      setWords(editor.storage.characterCount?.words() ?? 0);
      setChars(editor.storage.characterCount?.characters() ?? 0);
    };

    update(); // Initial
    editor.on('update', update);
    return () => { editor.off('update', update); };
  }, [editor]);

  if (!editor) return null;

  return (
    <div className="status-bar">
      <span>{words} words</span>
      <span>{chars} characters</span>
      {fontSize && fontSize !== 14 && <span>{Math.round((fontSize / 14) * 100)}%</span>}
    </div>
  );
}

export default React.memo(StatusBar);
