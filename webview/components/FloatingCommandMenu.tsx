import React, { useState, useEffect, useRef } from 'react';
import { FloatingMenu } from '@tiptap/react/menus';
import type { Editor } from '@tiptap/react';

interface FloatingCommandMenuProps {
  editor: Editor;
}

interface CommandItem {
  icon: string;
  label: string;
  description: string;
  action: (editor: Editor) => void;
}

const commands: CommandItem[] = [
  {
    icon: 'H1',
    label: 'Heading 1',
    description: 'Large heading',
    action: (e) => e.chain().focus().setHeading({ level: 1 }).run(),
  },
  {
    icon: 'H2',
    label: 'Heading 2',
    description: 'Medium heading',
    action: (e) => e.chain().focus().setHeading({ level: 2 }).run(),
  },
  {
    icon: 'H3',
    label: 'Heading 3',
    description: 'Small heading',
    action: (e) => e.chain().focus().setHeading({ level: 3 }).run(),
  },
  {
    icon: '\u2022',
    label: 'Bullet List',
    description: 'Unordered list',
    action: (e) => e.chain().focus().toggleBulletList().run(),
  },
  {
    icon: '1.',
    label: 'Numbered List',
    description: 'Ordered list',
    action: (e) => e.chain().focus().toggleOrderedList().run(),
  },
  {
    icon: '\u2611',
    label: 'Task List',
    description: 'Checklist with checkboxes',
    action: (e) => e.chain().focus().toggleTaskList().run(),
  },
  {
    icon: '\u275D',
    label: 'Blockquote',
    description: 'Quoted text block',
    action: (e) => e.chain().focus().toggleBlockquote().run(),
  },
  {
    icon: '</>',
    label: 'Code Block',
    description: 'Syntax-highlighted code',
    action: (e) => e.chain().focus().setCodeBlock().run(),
  },
  {
    icon: '\u229E',
    label: 'Table',
    description: '3\u00d73 table with header',
    action: (e) => e.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
  },
  {
    icon: '\u2014',
    label: 'Divider',
    description: 'Horizontal rule',
    action: (e) => e.chain().focus().setHorizontalRule().run(),
  },
  {
    icon: '\u2211',
    label: 'Math Block',
    description: 'LaTeX math expression',
    action: (e) => e.chain().focus().insertContent('$E = mc^2$').run(),
  },
];

export default function FloatingCommandMenu({ editor }: FloatingCommandMenuProps) {
  const [filter, setFilter] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isTypingSlash, setIsTypingSlash] = useState(false);

  const filtered = filter
    ? commands.filter(c =>
        c.label.toLowerCase().includes(filter.toLowerCase()) ||
        c.description.toLowerCase().includes(filter.toLowerCase())
      )
    : commands;

  // Reset when menu appears/disappears
  useEffect(() => {
    setFilter('');
    setSelectedIndex(0);
    setIsTypingSlash(false);
  }, []);

  // Listen for / character to activate filtering
  useEffect(() => {
    if (!editor) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      // Check if we're in the floating menu context (empty paragraph)
      const { $from } = editor.state.selection;
      const isEmptyParagraph = $from.parent.type.name === 'paragraph' && $from.parent.content.size === 0;

      if (!isEmptyParagraph) {
        setIsTypingSlash(false);
        setFilter('');
        return;
      }

      if (event.key === '/' && !isTypingSlash) {
        setIsTypingSlash(true);
        setFilter('');
        setSelectedIndex(0);
        return;
      }

      if (isTypingSlash) {
        if (event.key === 'Escape') {
          setIsTypingSlash(false);
          setFilter('');
          return;
        }
        if (event.key === 'ArrowDown') {
          event.preventDefault();
          setSelectedIndex(prev => (prev + 1) % Math.max(filtered.length, 1));
          return;
        }
        if (event.key === 'ArrowUp') {
          event.preventDefault();
          setSelectedIndex(prev => (prev - 1 + filtered.length) % Math.max(filtered.length, 1));
          return;
        }
        if (event.key === 'Enter' && filtered.length > 0) {
          event.preventDefault();
          // Delete the /filter text first
          const { from } = editor.state.selection;
          const textBefore = editor.state.doc.textBetween(
            $from.start(),
            from,
            ''
          );
          if (textBefore.startsWith('/')) {
            editor.commands.deleteRange({
              from: $from.start(),
              to: from,
            });
          }
          filtered[selectedIndex].action(editor);
          setIsTypingSlash(false);
          setFilter('');
          return;
        }
      }
    };

    // Track text changes to update filter
    const handleUpdate = () => {
      if (!isTypingSlash) return;
      const { $from } = editor.state.selection;
      const text = $from.parent.textContent;
      if (text.startsWith('/')) {
        setFilter(text.slice(1));
        setSelectedIndex(0);
      } else {
        setIsTypingSlash(false);
        setFilter('');
      }
    };

    editor.on('update', handleUpdate);
    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      editor.off('update', handleUpdate);
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [editor, isTypingSlash, filtered, selectedIndex]);

  return (
    <FloatingMenu
      editor={editor}
      tippyOptions={{
        duration: 150,
        placement: 'bottom-start',
        theme: 'floating-commands',
      }}
      shouldShow={({ editor, state }) => {
        const { $from } = state.selection;
        const isEmptyParagraph = $from.parent.type.name === 'paragraph' && $from.parent.content.size === 0;
        return isEmptyParagraph;
      }}
    >
      <div className="floating-menu">
        {!isTypingSlash ? (
          <div className="floating-menu-hint">
            Type <kbd>/</kbd> for commands
          </div>
        ) : (
          <div className="floating-menu-list">
            {filtered.length > 0 ? (
              filtered.map((cmd, i) => (
                <div
                  key={cmd.label}
                  className={`floating-menu-item ${i === selectedIndex ? 'selected' : ''}`}
                  onClick={() => {
                    // Delete /filter text
                    const { $from, from } = editor.state.selection;
                    const text = $from.parent.textContent;
                    if (text.startsWith('/')) {
                      editor.commands.deleteRange({
                        from: $from.start(),
                        to: $from.start() + text.length,
                      });
                    }
                    cmd.action(editor);
                    setIsTypingSlash(false);
                    setFilter('');
                  }}
                  onMouseEnter={() => setSelectedIndex(i)}
                >
                  <span className="floating-menu-icon">{cmd.icon}</span>
                  <div className="floating-menu-text">
                    <span className="floating-menu-label">{cmd.label}</span>
                    <span className="floating-menu-desc">{cmd.description}</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="floating-menu-item" style={{ opacity: 0.5 }}>
                No matching commands
              </div>
            )}
          </div>
        )}
      </div>
    </FloatingMenu>
  );
}
