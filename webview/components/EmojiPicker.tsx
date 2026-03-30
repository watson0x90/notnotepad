import React, { useState, useEffect, useRef } from 'react';
import type { Editor } from '@tiptap/react';

interface EmojiPickerProps {
  editor: Editor;
  onClose: () => void;
}

const emojiCategories = {
  'Smileys': ['😀', '😃', '😄', '😁', '😅', '😂', '🤣', '😊', '😇', '🙂', '😉', '😌', '😍', '🥰', '😘', '😗', '😙', '😚', '😋', '😛', '😜', '🤪', '😝', '🤑', '🤗', '🤭', '🤫', '🤔', '🤐', '🤨', '😐', '😑', '😶', '😏', '😒', '🙄', '😬', '🤥', '😌', '😔', '😪', '🤤', '😴', '😷', '🤒', '🤕', '🤢', '🤮', '🥵', '🥶', '🥴', '😵', '🤯', '🤠', '🥳', '🥸', '😎', '🤓', '🧐'],
  'Hands': ['👍', '👎', '👊', '✊', '🤛', '🤜', '👏', '🙌', '👐', '🤲', '🤝', '🙏', '✌️', '🤞', '🤟', '🤘', '👌', '🤌', '🤏', '👈', '👉', '👆', '👇', '☝️', '✋', '🤚', '🖐️', '🖖', '👋', '🤙', '💪', '🦾', '🖕', '✍️'],
  'Nature': ['🌸', '🌺', '🌻', '🌹', '🌷', '🌼', '🌱', '🌲', '🌳', '🌴', '🌵', '🍀', '🍁', '🍂', '🍃', '🌿', '☘️', '🪴', '🌈', '☀️', '🌤️', '⛅', '🌥️', '☁️', '🌧️', '⛈️', '🌩️', '❄️', '💧', '🌊', '🔥', '⭐', '🌟', '💫', '✨', '☄️', '🌙', '🌑', '🌕'],
  'Objects': ['💡', '🔋', '💻', '⌨️', '🖥️', '🖨️', '📱', '☎️', '📞', '📟', '📠', '📺', '📻', '🎙️', '📷', '📸', '📹', '🎥', '📽️', '📀', '💿', '📝', '📋', '📌', '📎', '🔗', '📐', '📏', '✂️', '🗑️', '📁', '📂', '📄', '📊', '📈', '📉'],
  'Symbols': ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '✅', '❌', '⭕', '❗', '❓', '‼️', '⁉️', '💯', '🔴', '🟠', '🟡', '🟢', '🔵', '🟣', '⚫', '⚪', '🟤', '▪️', '▫️', '◾', '◽'],
};

export default function EmojiPicker({ editor, onClose }: EmojiPickerProps) {
  const [category, setCategory] = useState<string>(Object.keys(emojiCategories)[0]);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [onClose]);

  const insertEmoji = (emoji: string) => {
    editor.chain().focus().insertContent(emoji).run();
    onClose();
  };

  const categoryNames = Object.keys(emojiCategories);

  return (
    <div className="emoji-picker popover" ref={containerRef} style={{ minWidth: '280px' }}>
      <div className="emoji-categories">
        {categoryNames.map(cat => (
          <button
            key={cat}
            className={`emoji-category-btn ${cat === category ? 'active' : ''}`}
            onClick={() => setCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>
      <div className="emoji-grid">
        {(emojiCategories as Record<string, string[]>)[category].map((emoji, i) => (
          <button
            key={i}
            className="emoji-item"
            onClick={() => insertEmoji(emoji)}
            title={emoji}
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>
  );
}
