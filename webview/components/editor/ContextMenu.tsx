import React, { useEffect, useRef } from 'react';
import type { Editor } from '@tiptap/react';

interface ContextMenuProps {
  editor: Editor;
  x: number;
  y: number;
  onClose: () => void;
}

interface MenuItem {
  label: string;
  shortcut?: string;
  action: () => void;
  divider?: boolean;
  disabled?: boolean;
}

export default function ContextMenu({ editor, x, y, onClose }: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = () => onClose();
    const handleKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('click', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('click', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [onClose]);

  // Adjust position to stay within viewport
  useEffect(() => {
    if (!menuRef.current) return;
    const rect = menuRef.current.getBoundingClientRect();
    if (rect.right > window.innerWidth) {
      menuRef.current.style.left = `${x - rect.width}px`;
    }
    if (rect.bottom > window.innerHeight) {
      menuRef.current.style.top = `${y - rect.height}px`;
    }
  }, [x, y]);

  const hasSelection = !editor.state.selection.empty;

  const items: MenuItem[] = [
    { label: 'Cut', shortcut: 'Ctrl+X', action: () => document.execCommand('cut'), disabled: !hasSelection },
    { label: 'Copy', shortcut: 'Ctrl+C', action: () => document.execCommand('copy'), disabled: !hasSelection },
    { label: 'Paste', shortcut: 'Ctrl+V', action: () => document.execCommand('paste') },
    { label: 'Select All', shortcut: 'Ctrl+A', action: () => editor.commands.selectAll(), divider: true },
    { label: 'Bold', shortcut: 'Ctrl+B', action: () => editor.chain().focus().toggleBold().run(), disabled: !hasSelection },
    { label: 'Italic', shortcut: 'Ctrl+I', action: () => editor.chain().focus().toggleItalic().run(), disabled: !hasSelection },
    { label: 'Underline', shortcut: 'Ctrl+U', action: () => editor.chain().focus().toggleUnderline().run(), disabled: !hasSelection },
    { label: 'Strikethrough', action: () => editor.chain().focus().toggleStrike().run(), disabled: !hasSelection, divider: true },
    {
      label: editor.getAttributes('link').href ? 'Remove Link' : 'Insert Link',
      action: () => {
        if (editor.getAttributes('link').href) {
          editor.chain().focus().unsetLink().run();
        } else {
          const input = window.prompt('URL:');
          if (input) editor.chain().focus().setLink({ href: input }).run();
        }
      },
      disabled: !hasSelection && !editor.getAttributes('link').href,
    },
  ];

  return (
    <div
      ref={menuRef}
      className="context-menu"
      style={{ left: x, top: y }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {items.map((item, i) => (
        <React.Fragment key={item.label}>
          {item.divider && i > 0 && <div className="context-menu-divider" />}
          <button
            className={`context-menu-item ${item.disabled ? 'disabled' : ''}`}
            onClick={() => { if (!item.disabled) { item.action(); onClose(); } }}
            disabled={item.disabled}
          >
            <span className="context-menu-label">{item.label}</span>
            {item.shortcut && <span className="context-menu-shortcut">{item.shortcut}</span>}
          </button>
        </React.Fragment>
      ))}
    </div>
  );
}
