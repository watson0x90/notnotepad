import React, { useState, useEffect } from 'react';
import type { Editor } from '@tiptap/react';

interface StatusBarProps {
  editor: Editor | null;
}

function StatusBar({ editor }: StatusBarProps) {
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
    </div>
  );
}

export default React.memo(StatusBar);
