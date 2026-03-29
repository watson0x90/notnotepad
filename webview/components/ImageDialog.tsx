import React, { useState, useEffect } from 'react';
import type { Editor } from '@tiptap/react';
import { getVsCodeApi } from '../lib/vscodeApi';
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

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest('.image-dialog')) onClose();
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [onClose]);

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
    let parsed: URL;
    try {
      parsed = new URL(trimmed);
    } catch {
      alert('Please enter a valid URL.');
      return;
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      alert('Only http: and https: URLs are allowed.');
      return;
    }
    editor.chain().focus().setImage({ src: trimmed, alt: '' }).run();
    onClose();
  };

  const requestFilePicker = () => {
    const msg: WebviewMessage = { type: 'insertImage', mode: 'file' };
    vscode.postMessage(msg);
  };

  if (mode === 'url') {
    return (
      <div className="image-dialog popover">
        <input type="url" className="popover-input" placeholder="https://example.com/image.png"
          value={url} onChange={(e) => setUrl(e.target.value)} autoFocus
          onKeyDown={(e) => { if (e.key === 'Enter') insertFromUrl(); if (e.key === 'Escape') onClose(); }} />
        <div className="popover-actions">
          <button className="popover-btn popover-btn-primary" onClick={insertFromUrl}>Insert</button>
          <button className="popover-btn" onClick={() => setMode('choose')}>Back</button>
        </div>
      </div>
    );
  }

  return (
    <div className="image-dialog popover">
      <div className="popover-actions" style={{ flexDirection: 'column', gap: '6px' }}>
        <button className="popover-btn popover-btn-primary" onClick={() => setMode('url')}>🔗 Paste URL</button>
        <button className="popover-btn popover-btn-primary" onClick={requestFilePicker}>📁 Local File</button>
      </div>
    </div>
  );
}
