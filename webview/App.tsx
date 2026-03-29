import React, { useState, useEffect, useCallback } from 'react';
import { getVsCodeApi } from './lib/vscodeApi';
import type { ExtensionMessage, WebviewMessage } from '@shared/protocol';

const vscode = getVsCodeApi();

export default function App() {
  const [content, setContent] = useState<string>('');
  const [fileType, setFileType] = useState<'md' | 'txt'>('md');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const handleMessage = (event: MessageEvent<ExtensionMessage>) => {
      const msg = event.data;
      switch (msg.type) {
        case 'init':
          setContent(msg.content);
          setFileType(msg.fileType);
          setReady(true);
          break;
        case 'update':
          setContent(msg.content);
          break;
        case 'theme':
          // Theme handled by VS Code CSS classes on body
          break;
        case 'imageInserted':
          // Will be handled by Editor component via ref
          break;
      }
    };

    window.addEventListener('message', handleMessage);

    // Signal ready to extension host
    const readyMsg: WebviewMessage = { type: 'ready' };
    vscode.postMessage(readyMsg);

    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const handleEdit = useCallback((newContent: string) => {
    const msg: WebviewMessage = { type: 'edit', content: newContent };
    vscode.postMessage(msg);
  }, []);

  if (!ready) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="notnotepad">
      <div className="editor-placeholder">
        <p>NotNotepad — {fileType.toUpperCase()} mode</p>
        <p>Content length: {content.length}</p>
      </div>
    </div>
  );
}
