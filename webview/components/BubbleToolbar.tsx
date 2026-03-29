import React from 'react';
import { BubbleMenu } from '@tiptap/react/menus';
import type { Editor } from '@tiptap/react';

interface BubbleToolbarProps {
  editor: Editor;
}

export default function BubbleToolbar({ editor }: BubbleToolbarProps) {
  return (
    <BubbleMenu editor={editor} tippyOptions={{ duration: 150 }} className="bubble-toolbar">
      <button
        className={`bubble-btn ${editor.isActive('bold') ? 'active' : ''}`}
        onClick={() => editor.chain().focus().toggleBold().run()}
      >B</button>
      <button
        className={`bubble-btn ${editor.isActive('italic') ? 'active' : ''}`}
        onClick={() => editor.chain().focus().toggleItalic().run()}
      >I</button>
      <button
        className={`bubble-btn ${editor.isActive('underline') ? 'active' : ''}`}
        onClick={() => editor.chain().focus().toggleUnderline().run()}
      >U</button>
      <button
        className={`bubble-btn ${editor.isActive('strike') ? 'active' : ''}`}
        onClick={() => editor.chain().focus().toggleStrike().run()}
      >S</button>
      <button
        className={`bubble-btn ${editor.isActive('code') ? 'active' : ''}`}
        onClick={() => editor.chain().focus().toggleCode().run()}
      >&lt;/&gt;</button>
      <button
        className={`bubble-btn ${editor.isActive('link') ? 'active' : ''}`}
        onClick={() => {
          const url = editor.getAttributes('link').href;
          if (url) {
            editor.chain().focus().unsetLink().run();
          } else {
            // TODO: replace window.prompt with a proper popover before re-enabling BubbleToolbar
            const href = window.prompt('URL:');
            if (href) editor.chain().focus().setLink({ href }).run();
          }
        }}
      >&#x1F517;</button>
    </BubbleMenu>
  );
}
