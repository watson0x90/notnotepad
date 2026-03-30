import React, { useState, useRef, useEffect } from 'react';
import { BubbleMenu } from '@tiptap/react/menus';
import type { Editor } from '@tiptap/react';

interface BubbleToolbarProps {
  editor: Editor;
}

export default function BubbleToolbar({ editor }: BubbleToolbarProps) {
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const linkInputRef = useRef<HTMLInputElement>(null);

  // Focus the input when it appears
  useEffect(() => {
    if (showLinkInput && linkInputRef.current) {
      linkInputRef.current.focus();
    }
  }, [showLinkInput]);

  const openLinkInput = () => {
    const existing = editor.getAttributes('link').href || '';
    setLinkUrl(existing);
    setShowLinkInput(true);
  };

  const applyLink = () => {
    const url = linkUrl.trim();
    if (url) {
      editor.chain().focus().setLink({ href: url }).run();
    } else {
      editor.chain().focus().unsetLink().run();
    }
    setShowLinkInput(false);
    setLinkUrl('');
  };

  const removeLink = () => {
    editor.chain().focus().unsetLink().run();
    setShowLinkInput(false);
    setLinkUrl('');
  };

  return (
    <BubbleMenu
      editor={editor}
      tippyOptions={{ duration: 150, maxWidth: 400 }}
      className="bubble-toolbar"
    >
      {showLinkInput ? (
        <div className="bubble-link-input">
          <input
            ref={linkInputRef}
            type="url"
            className="bubble-link-field"
            placeholder="https://example.com"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') { e.preventDefault(); applyLink(); }
              if (e.key === 'Escape') { e.preventDefault(); setShowLinkInput(false); }
            }}
          />
          <button className="bubble-btn" onClick={applyLink} title="Apply">✓</button>
          {editor.isActive('link') && (
            <button className="bubble-btn" onClick={removeLink} title="Remove link">✕</button>
          )}
        </div>
      ) : (
        <>
          <button
            className={`bubble-btn ${editor.isActive('bold') ? 'active' : ''}`}
            onClick={() => editor.chain().focus().toggleBold().run()}
            title="Bold"
          ><strong>B</strong></button>
          <button
            className={`bubble-btn ${editor.isActive('italic') ? 'active' : ''}`}
            onClick={() => editor.chain().focus().toggleItalic().run()}
            title="Italic"
          ><em>I</em></button>
          <button
            className={`bubble-btn ${editor.isActive('underline') ? 'active' : ''}`}
            onClick={() => editor.chain().focus().toggleUnderline().run()}
            title="Underline"
          ><span style={{ textDecoration: 'underline' }}>U</span></button>
          <button
            className={`bubble-btn ${editor.isActive('strike') ? 'active' : ''}`}
            onClick={() => editor.chain().focus().toggleStrike().run()}
            title="Strikethrough"
          ><span style={{ textDecoration: 'line-through' }}>S</span></button>
          <button
            className={`bubble-btn ${editor.isActive('code') ? 'active' : ''}`}
            onClick={() => editor.chain().focus().toggleCode().run()}
            title="Code"
          >&lt;/&gt;</button>
          <button
            className={`bubble-btn ${editor.isActive('link') ? 'active' : ''}`}
            onClick={openLinkInput}
            title="Link"
          >🔗</button>
        </>
      )}
    </BubbleMenu>
  );
}
