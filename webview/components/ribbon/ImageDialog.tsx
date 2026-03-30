import React, { useState, useEffect, useRef } from 'react';
import type { Editor } from '@tiptap/react';
import { getVsCodeApi } from '../../lib/vscodeApi';
import { validateImagePath } from '../../lib/validateImagePath';
import type { WebviewMessage } from '@shared/protocol';

interface ImageDialogProps {
  editor: Editor;
  fileType: 'md' | 'txt';
  onClose: () => void;
}

const vscode = getVsCodeApi();

export default function ImageDialog({ editor, fileType, onClose }: ImageDialogProps) {
  const [mode, setMode] = useState<'choose' | 'url'>('choose');
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  // Close on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest('.image-dialog')) onClose();
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [onClose]);

  // Listen for imageInserted response (from file picker flow)
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data.type === 'imageInserted') {
        editor.chain().focus().setImage({ src: event.data.src, alt: event.data.alt }).run();
        onClose();
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [editor, onClose]);

  const insertFromUrl = () => {
    const trimmed = url.trim();
    if (!trimmed) return;

    const validation = validateImagePath(trimmed);
    if (!validation.valid) {
      setError(validation.warning || 'Invalid URL or path.');
      return;
    }
    if (validation.type !== 'url') {
      setError('Please enter an http:// or https:// URL. Use the @ shorthand in the editor for local files.');
      return;
    }

    editor.chain().focus().setImage({ src: trimmed, alt: '' }).run();
    onClose();
  };

  const requestFilePicker = () => {
    const msg: WebviewMessage = { type: 'insertImage', mode: 'file' };
    vscode.postMessage(msg);
    // Dialog stays open until imageInserted response arrives
  };

  if (mode === 'url') {
    return (
      <div className="image-dialog popover">
        <input
          ref={inputRef}
          type="url"
          className="popover-input"
          placeholder="https://example.com/image.png"
          value={url}
          onChange={(e) => { setUrl(e.target.value); setError(''); }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') insertFromUrl();
            if (e.key === 'Escape') onClose();
          }}
          autoFocus
        />
        {error && (
          <div className="image-warning">⚠ {error}</div>
        )}
        <div className="popover-actions">
          <button className="popover-btn popover-btn-primary" onClick={insertFromUrl}>Insert</button>
          <button className="popover-btn" onClick={() => { setMode('choose'); setError(''); }}>Back</button>
        </div>
      </div>
    );
  }

  return (
    <div className="image-dialog popover">
      <div className="popover-actions" style={{ flexDirection: 'column', gap: '6px' }}>
        <button className="popover-btn popover-btn-primary" onClick={requestFilePicker}>
          📁 Browse Local File
        </button>
        <button className="popover-btn popover-btn-primary" onClick={() => setMode('url')}>
          🔗 Paste URL
        </button>
      </div>
    </div>
  );
}
