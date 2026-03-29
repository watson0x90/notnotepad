import React, { useState, useEffect, useRef } from 'react';
import type { Editor } from '@tiptap/react';

interface LinkPopoverProps {
  editor: Editor;
  onClose: () => void;
}

export default function LinkPopover({ editor, onClose }: LinkPopoverProps) {
  const [url, setUrl] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const attrs = editor.getAttributes('link');
    if (attrs.href) setUrl(attrs.href);
    inputRef.current?.focus();
  }, [editor]);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest('.link-popover')) onClose();
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [onClose]);

  const apply = () => {
    if (url.trim()) editor.chain().focus().setLink({ href: url.trim() }).run();
    else editor.chain().focus().unsetLink().run();
    onClose();
  };

  const remove = () => {
    editor.chain().focus().unsetLink().run();
    onClose();
  };

  return (
    <div className="link-popover popover">
      <input ref={inputRef} type="url" className="popover-input" placeholder="https://example.com"
        value={url} onChange={(e) => setUrl(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') apply(); if (e.key === 'Escape') onClose(); }} />
      <div className="popover-actions">
        <button className="popover-btn popover-btn-primary" onClick={apply}>Apply</button>
        <button className="popover-btn" onClick={remove}>Remove</button>
      </div>
    </div>
  );
}
