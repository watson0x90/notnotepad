import React, { useRef } from 'react';

interface SourceEditorProps {
  content: string;
  onChange: (content: string) => void;
}

export default function SourceEditor({ content, onChange }: SourceEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  return (
    <div className="source-editor">
      <textarea
        ref={textareaRef}
        className="source-textarea"
        value={content}
        onChange={(e) => onChange(e.target.value)}
        spellCheck={false}
      />
    </div>
  );
}
