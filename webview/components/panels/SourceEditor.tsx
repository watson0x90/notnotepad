import React from 'react';

interface SourceEditorProps {
  content: string;
  onChange: (content: string) => void;
}

function SourceEditor({ content, onChange }: SourceEditorProps) {
  return (
    <div className="source-editor">
      <textarea
        className="source-textarea"
        value={content}
        onChange={(e) => onChange(e.target.value)}
        spellCheck={false}
      />
    </div>
  );
}

export default React.memo(SourceEditor);
