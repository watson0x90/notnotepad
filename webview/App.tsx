import React, { useState, useEffect, useCallback } from 'react';
import { getVsCodeApi } from './lib/vscodeApi';
import type { ExtensionMessage, WebviewMessage } from '@shared/protocol';
import Editor from './components/Editor';
import Ribbon from './components/Ribbon';
import TxtBanner from './components/TxtBanner';
import StatusBar from './components/StatusBar';
import SourceEditor from './components/SourceEditor';
import { textToHtml } from './lib/textToHtml';
import type { Editor as TiptapEditor } from '@tiptap/react';
import './styles/editor.css';

const vscode = getVsCodeApi();

export default function App() {
  const [content, setContent] = useState<string>('');
  const [fileType, setFileType] = useState<'md' | 'txt'>('md');
  const [baseUri, setBaseUri] = useState<string>('');
  const [ready, setReady] = useState(false);
  const [editorInstance, setEditorInstance] = useState<TiptapEditor | null>(null);
  const [viewMode, setViewMode] = useState<'rich' | 'source' | 'split'>('rich');
  const [sourceContent, setSourceContent] = useState<string>('');
  const [showInvisible, setShowInvisible] = useState(false);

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

  const syncToSource = useCallback(() => {
    if (editorInstance && !editorInstance.isDestroyed) {
      const md = fileType === 'md'
        ? editorInstance.getMarkdown()
        : editorInstance.getText();
      setSourceContent(md);
    }
  }, [editorInstance, fileType]);

  const syncFromSource = useCallback(() => {
    if (editorInstance && !editorInstance.isDestroyed) {
      if (fileType === 'md') {
        editorInstance.commands.setContent(sourceContent, { contentType: 'markdown' });
      } else {
        editorInstance.commands.setContent(textToHtml(sourceContent));
      }
    }
  }, [editorInstance, fileType, sourceContent]);

  const handleViewModeChange = useCallback((newMode: 'rich' | 'source' | 'split') => {
    if (newMode === 'source' || newMode === 'split') {
      syncToSource();
    }
    if ((viewMode === 'source') && (newMode === 'rich')) {
      setTimeout(() => syncFromSource(), 0);
    }
    setViewMode(newMode);
  }, [viewMode, syncToSource, syncFromSource]);

  const handleSourceChange = useCallback((newSource: string) => {
    setSourceContent(newSource);
    handleEdit(newSource);
    if (viewMode === 'split' && editorInstance && !editorInstance.isDestroyed) {
      if (fileType === 'md') {
        editorInstance.commands.setContent(newSource, { contentType: 'markdown' });
      } else {
        editorInstance.commands.setContent(textToHtml(newSource));
      }
    }
  }, [viewMode, editorInstance, fileType, handleEdit]);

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
      <Ribbon editor={editorInstance} fileType={fileType} viewMode={viewMode} onViewModeChange={handleViewModeChange} showInvisible={showInvisible} onToggleInvisible={() => setShowInvisible(!showInvisible)} />
      {fileType === 'txt' && <TxtBanner />}

      {viewMode === 'rich' && (
        <Editor
          content={content}
          fileType={fileType}
          baseUri={baseUri}
          showInvisible={showInvisible}
          onEdit={handleEdit}
          onEditorReady={setEditorInstance}
        />
      )}

      {viewMode === 'source' && (
        <SourceEditor
          content={sourceContent}
          onChange={handleSourceChange}
        />
      )}

      {viewMode === 'split' && (
        <div className="split-view">
          <SourceEditor
            content={sourceContent}
            onChange={handleSourceChange}
          />
          <div className="split-divider" />
          <Editor
            content={content}
            fileType={fileType}
            baseUri={baseUri}
            showInvisible={showInvisible}
            onEdit={handleEdit}
            onEditorReady={setEditorInstance}
          />
        </div>
      )}

      <StatusBar editor={editorInstance} />
    </div>
  );
}
