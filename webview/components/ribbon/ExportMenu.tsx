import React, { useEffect, useRef } from 'react';
import type { Editor } from '@tiptap/react';
import { getVsCodeApi } from '../../lib/vscodeApi';
import type { WebviewMessage } from '@shared/protocol';

const vscode = getVsCodeApi();

interface ExportMenuProps {
  editor: Editor;
  onClose: () => void;
}

export default function ExportMenu({ editor, onClose }: ExportMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [onClose]);

  const exportHtml = () => {
    const html = editor.getHTML();
    const msg: WebviewMessage = { type: 'exportHtml', html };
    vscode.postMessage(msg);
    onClose();
  };

  const copyHtml = () => {
    const html = editor.getHTML();
    navigator.clipboard.writeText(html).then(() => {
      // Could show a toast notification
    });
    onClose();
  };

  const copyMarkdown = () => {
    const md = editor.storage.markdown ? editor.getMarkdown() : editor.getText();
    navigator.clipboard.writeText(md).then(() => {
      // Could show a toast notification
    });
    onClose();
  };

  return (
    <div className="export-menu popover" ref={menuRef}>
      <button className="export-menu-item" onClick={exportHtml}>
        Export as HTML
      </button>
      <button className="export-menu-item" onClick={copyHtml}>
        Copy as HTML
      </button>
      <button className="export-menu-item" onClick={copyMarkdown}>
        Copy as Markdown
      </button>
    </div>
  );
}
