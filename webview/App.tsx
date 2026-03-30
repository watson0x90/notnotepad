import React, { useState, useEffect, useCallback } from 'react';
import { getVsCodeApi } from './lib/vscodeApi';
import type { ExtensionMessage, WebviewMessage } from '@shared/protocol';
import Editor from './components/Editor';
import Ribbon from './components/Ribbon';
import TxtBanner from './components/TxtBanner';
import StatusBar from './components/StatusBar';
import type { Editor as TiptapEditor } from '@tiptap/react';
import './styles/editor.css';

const vscode = getVsCodeApi();

export default function App() {
  const [content, setContent] = useState<string>('');
  const [fileType, setFileType] = useState<'md' | 'txt'>('md');
  const [baseUri, setBaseUri] = useState<string>('');
  const [ready, setReady] = useState(false);
  const [editorInstance, setEditorInstance] = useState<TiptapEditor | null>(null);

  useEffect(() => {
    const handleMessage = (event: MessageEvent<ExtensionMessage>) => {
      const msg = event.data;
      switch (msg.type) {
        case 'init':
          setContent(msg.content);
          setFileType(msg.fileType);
          setBaseUri(msg.baseUri);
          setReady(true);
          break;
        case 'update':
          setContent(msg.content);
          break;
      }
    };

    window.addEventListener('message', handleMessage);

    const readyMsg: WebviewMessage = { type: 'ready' };
    vscode.postMessage(readyMsg);

    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const handleEdit = useCallback((newContent: string) => {
    const msg: WebviewMessage = { type: 'edit', content: newContent };
    vscode.postMessage(msg);
  }, []);

  if (!ready) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100vh',
        color: 'var(--vscode-foreground)',
      }}>
        Loading...
      </div>
    );
  }

  return (
    <div className="notnotepad" style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100vh',
      overflow: 'hidden',
    }}>
      <Ribbon editor={editorInstance} fileType={fileType} />
      {fileType === 'txt' && <TxtBanner />}
      <Editor
        content={content}
        fileType={fileType}
        baseUri={baseUri}
        onEdit={handleEdit}
        onEditorReady={setEditorInstance}
      />
      <StatusBar editor={editorInstance} />
    </div>
  );
}
