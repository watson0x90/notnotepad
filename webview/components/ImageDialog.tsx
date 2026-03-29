import React, { useState, useEffect, useRef, useCallback } from 'react';
import type { Editor } from '@tiptap/react';
import { getVsCodeApi } from '../lib/vscodeApi';
import { validateImagePath } from '../lib/validateImagePath';
import type { WebviewMessage } from '@shared/protocol';

interface ImageDialogProps {
  editor: Editor;
  fileType: 'md' | 'txt';
  onClose: () => void;
}

interface FileEntry {
  name: string;
  isDirectory: boolean;
  isImage: boolean;
}

const vscode = getVsCodeApi();

export default function ImageDialog({ editor, fileType, onClose }: ImageDialogProps) {
  const [input, setInput] = useState('');
  const [suggestions, setSuggestions] = useState<FileEntry[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [currentDir, setCurrentDir] = useState('.');
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);

  const validation = validateImagePath(input);

  // Close on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest('.image-dialog')) onClose();
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [onClose]);

  // Listen for messages from extension host
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const data = event.data;
      if (data.type === 'imageInserted') {
        editor.chain().focus().setImage({ src: data.src, alt: data.alt }).run();
        onClose();
      } else if (data.type === 'fileList') {
        setSuggestions(data.files);
        setShowSuggestions(true);
        setSelectedIndex(-1);
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [editor, onClose]);

  // Request file listing when input changes and starts with @
  const lastRequestedDir = useRef<string | null>(null);

  useEffect(() => {
    if (!input.startsWith('@')) {
      setShowSuggestions(false);
      setSuggestions([]);
      lastRequestedDir.current = null;
      return;
    }

    const pathAfterAt = input.slice(1); // Remove @
    // Extract directory portion
    const lastSlash = pathAfterAt.lastIndexOf('/');
    const dir = lastSlash === -1 ? '.' : pathAfterAt.slice(0, lastSlash) || '.';

    // Always request when directory changes (use ref to avoid stale closure)
    if (dir !== lastRequestedDir.current) {
      lastRequestedDir.current = dir;
      setCurrentDir(dir);
      const msg: WebviewMessage = { type: 'browseFiles', directory: dir === '.' ? '.' : dir };
      vscode.postMessage(msg);
    } else {
      // Same directory, just show existing suggestions (filtered by typed text)
      setShowSuggestions(true);
    }
  }, [input]);

  // Filter suggestions based on typed filename
  const filteredSuggestions = useCallback(() => {
    if (!input.startsWith('@')) return [];
    const pathAfterAt = input.slice(1);
    const lastSlash = pathAfterAt.lastIndexOf('/');
    const filter = lastSlash === -1 ? pathAfterAt : pathAfterAt.slice(lastSlash + 1);

    if (!filter) return suggestions;
    return suggestions.filter(f => f.name.toLowerCase().startsWith(filter.toLowerCase()));
  }, [input, suggestions])();

  const insertImage = () => {
    const trimmed = input.trim();
    if (!trimmed || !validation.valid) return;

    if (validation.type === 'at-shorthand') {
      // Strip the @ prefix and resolve via extension host
      let relativePath = trimmed.slice(1); // Remove @
      // Strip leading slash if present
      if (relativePath.startsWith('/')) {
        relativePath = relativePath.slice(1);
      }
      if (relativePath) {
        const msg: WebviewMessage = { type: 'resolveImagePath', relativePath };
        vscode.postMessage(msg);
      }
    } else if (validation.type === 'url') {
      editor.chain().focus().setImage({ src: trimmed, alt: '' }).run();
      onClose();
    } else if (validation.type === 'relative') {
      editor.chain().focus().setImage({ src: trimmed, alt: trimmed.split(/[/\\]/).pop()?.replace(/\.[^.]+$/, '') || '' }).run();
      onClose();
    } else if (validation.type === 'absolute') {
      editor.chain().focus().setImage({ src: trimmed, alt: trimmed.split(/[/\\]/).pop()?.replace(/\.[^.]+$/, '') || '' }).run();
      onClose();
    }
  };

  const selectSuggestion = (entry: FileEntry) => {
    const pathAfterAt = input.slice(1);
    const lastSlash = pathAfterAt.lastIndexOf('/');
    const dirPrefix = lastSlash === -1 ? '' : pathAfterAt.slice(0, lastSlash + 1);

    if (entry.isDirectory) {
      // Navigate into the directory
      setInput('@/' + dirPrefix + entry.name + '/');
      setShowSuggestions(false);
    } else {
      // Image file selected — resolve and insert immediately
      const relativePath = dirPrefix + entry.name;
      const msg: WebviewMessage = { type: 'resolveImagePath', relativePath };
      vscode.postMessage(msg);
      // Dialog will close when imageInserted response arrives
      return;
    }
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
      return;
    }

    if (showSuggestions && filteredSuggestions.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex(prev => Math.min(prev + 1, filteredSuggestions.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex(prev => Math.max(prev - 1, -1));
      } else if (e.key === 'Enter' && selectedIndex >= 0) {
        e.preventDefault();
        selectSuggestion(filteredSuggestions[selectedIndex]);
        return;
      } else if (e.key === 'Tab' && selectedIndex >= 0) {
        e.preventDefault();
        selectSuggestion(filteredSuggestions[selectedIndex]);
        return;
      }
    }

    if (e.key === 'Enter' && (!showSuggestions || selectedIndex < 0)) {
      insertImage();
    }
  };

  const requestFilePicker = () => {
    const msg: WebviewMessage = { type: 'insertImage', mode: 'file' };
    vscode.postMessage(msg);
  };

  return (
    <div className="image-dialog popover" style={{ minWidth: '300px' }}>
      <div style={{ marginBottom: '6px', fontSize: '12px', color: 'var(--vscode-descriptionForeground)' }}>
        Enter URL, local path, or type <strong>@/</strong> to browse files
      </div>

      <div style={{ position: 'relative' }}>
        <input
          ref={inputRef}
          type="text"
          className="popover-input"
          placeholder="https://... or @/assets/image.png"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          autoFocus
        />

        {/* Autocomplete dropdown */}
        {showSuggestions && input.startsWith('@') && (
          <div className="image-suggestions">
            {filteredSuggestions.length > 0 ? (
              filteredSuggestions.map((entry, i) => (
                <div
                  key={entry.name}
                  className={`image-suggestion ${i === selectedIndex ? 'selected' : ''}`}
                  onClick={() => selectSuggestion(entry)}
                  onMouseEnter={() => setSelectedIndex(i)}
                >
                  <span className="suggestion-icon">{entry.isDirectory ? '📁' : '🖼'}</span>
                  <span className="suggestion-name">{entry.name}</span>
                </div>
              ))
            ) : (
              <div className="image-suggestion" style={{ opacity: 0.6, cursor: 'default' }}>
                <span className="suggestion-icon">📭</span>
                <span className="suggestion-name">No images found in this directory</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Validation warning */}
      {validation.warning && input.trim() && (
        <div className="image-warning">
          ⚠ {validation.warning}
        </div>
      )}

      {/* Path type indicator */}
      {validation.valid && input.trim() && (
        <div style={{ fontSize: '11px', color: 'var(--vscode-descriptionForeground)', marginTop: '4px' }}>
          {validation.type === 'url' && '🌐 Web URL'}
          {validation.type === 'relative' && '📄 Relative path'}
          {validation.type === 'absolute' && '💾 Absolute path'}
          {validation.type === 'at-shorthand' && '@ Document-relative path'}
        </div>
      )}

      <div className="popover-actions" style={{ marginTop: '8px' }}>
        <button
          className="popover-btn popover-btn-primary"
          onClick={insertImage}
          disabled={!validation.valid || !input.trim()}
        >
          Insert
        </button>
        <button className="popover-btn" onClick={requestFilePicker}>
          📁 Browse...
        </button>
      </div>
    </div>
  );
}
