import React, { useState, useEffect, useRef, forwardRef, useImperativeHandle } from 'react';

export interface SlashCommandPopupRef {
  onKeyDown: (event: KeyboardEvent) => boolean;
}

interface CommandItem {
  icon: string;
  label: string;
  description: string;
  action: (editor: any) => void;
}

const commands: CommandItem[] = [
  { icon: 'H1', label: 'Heading 1', description: 'Large heading', action: (e) => e.chain().focus().setHeading({ level: 1 }).run() },
  { icon: 'H2', label: 'Heading 2', description: 'Medium heading', action: (e) => e.chain().focus().setHeading({ level: 2 }).run() },
  { icon: 'H3', label: 'Heading 3', description: 'Small heading', action: (e) => e.chain().focus().setHeading({ level: 3 }).run() },
  { icon: '•', label: 'Bullet List', description: 'Unordered list', action: (e) => e.chain().focus().toggleBulletList().run() },
  { icon: '1.', label: 'Numbered List', description: 'Ordered list', action: (e) => e.chain().focus().toggleOrderedList().run() },
  { icon: '☑', label: 'Task List', description: 'Checklist with checkboxes', action: (e) => e.chain().focus().toggleTaskList().run() },
  { icon: '❝', label: 'Blockquote', description: 'Quoted text block', action: (e) => e.chain().focus().toggleBlockquote().run() },
  { icon: '</>', label: 'Code Block', description: 'Syntax-highlighted code', action: (e) => e.chain().focus().setCodeBlock().run() },
  { icon: '⊞', label: 'Table', description: '3×3 table with header', action: (e) => e.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run() },
  { icon: '—', label: 'Divider', description: 'Horizontal rule', action: (e) => e.chain().focus().setHorizontalRule().run() },
  { icon: '∑', label: 'Math', description: 'LaTeX math expression', action: (e) => e.chain().focus().insertContent('$E = mc^2$').run() },
];

interface SlashCommandPopupProps {
  query: string;
  command: (action: (editor: any) => void) => void;
}

const SlashCommandPopup = forwardRef<SlashCommandPopupRef, SlashCommandPopupProps>(
  ({ query, command }, ref) => {
    const [selectedIndex, setSelectedIndex] = useState(0);
    const containerRef = useRef<HTMLDivElement>(null);

    const filtered = query
      ? commands.filter(c =>
          c.label.toLowerCase().includes(query.toLowerCase()) ||
          c.description.toLowerCase().includes(query.toLowerCase())
        )
      : commands;

    useEffect(() => {
      setSelectedIndex(0);
    }, [query]);

    useImperativeHandle(ref, () => ({
      onKeyDown: (event: KeyboardEvent) => {
        if (event.key === 'ArrowDown') {
          setSelectedIndex(prev => (prev + 1) % Math.max(filtered.length, 1));
          return true;
        }
        if (event.key === 'ArrowUp') {
          setSelectedIndex(prev => (prev - 1 + filtered.length) % Math.max(filtered.length, 1));
          return true;
        }
        if (event.key === 'Enter') {
          if (filtered.length > 0 && selectedIndex < filtered.length) {
            command(filtered[selectedIndex].action);
          }
          return true;
        }
        return false;
      },
    }));

    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;
      const selected = container.children[selectedIndex] as HTMLElement;
      if (selected) selected.scrollIntoView({ block: 'nearest' });
    }, [selectedIndex]);

    if (filtered.length === 0) {
      return (
        <div className="slash-command-popup" ref={containerRef}>
          <div className="slash-command-item" style={{ opacity: 0.5 }}>No matching commands</div>
        </div>
      );
    }

    return (
      <div className="slash-command-popup" ref={containerRef}>
        {filtered.map((cmd, i) => (
          <div
            key={cmd.label}
            className={`slash-command-item ${i === selectedIndex ? 'selected' : ''}`}
            onClick={() => command(cmd.action)}
            onMouseEnter={() => setSelectedIndex(i)}
          >
            <span className="slash-command-icon">{cmd.icon}</span>
            <div className="slash-command-text">
              <span className="slash-command-label">{cmd.label}</span>
              <span className="slash-command-desc">{cmd.description}</span>
            </div>
          </div>
        ))}
      </div>
    );
  }
);

SlashCommandPopup.displayName = 'SlashCommandPopup';
export default SlashCommandPopup;
