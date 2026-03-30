import React, { useState, useEffect, useCallback, useRef } from 'react';
import { getVsCodeApi } from './lib/vscodeApi';
import type { ExtensionMessage, WebviewMessage } from '@shared/protocol';
import Editor from './components/Editor';
import Ribbon from './components/Ribbon';
import TxtBanner from './components/TxtBanner';
import StatusBar from './components/StatusBar';
import SourceEditor from './components/SourceEditor';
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

  // Ref to always have the latest editor instance without stale closures
  const editorRef = useRef<TiptapEditor | null>(null);
  const fileTypeRef = useRef(fileType);

  useEffect(() => { editorRef.current = editorInstance; }, [editorInstance]);
  useEffect(() => { fileTypeRef.current = fileType; }, [fileType]);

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

  // Get current content from the editor (always fresh, no stale closures)
  const getEditorContent = useCallback((): string => {
    const editor = editorRef.current;
    if (!editor || editor.isDestroyed) return '';
    return fileTypeRef.current === 'md'
      ? editor.getMarkdown()
      : editor.getText();
  }, []);

  // Set editor content from source string
  const setEditorContent = useCallback((source: string) => {
    const editor = editorRef.current;
    if (!editor || editor.isDestroyed) return;
    if (fileTypeRef.current === 'md') {
      editor.commands.setContent(source, { contentType: 'markdown' });
    } else {
      editor.commands.setContent(source || '<p></p>');
    }
  }, []);

  const handleViewModeChange = useCallback((newMode: 'rich' | 'source' | 'split') => {
    // When entering source or split, snapshot the editor content
    if (newMode === 'source' || newMode === 'split') {
      setSourceContent(getEditorContent());
    }
    // When leaving source mode back to rich, push source into editor
    if (newMode === 'rich') {
      // Use functional state update to get the latest sourceContent
      setSourceContent(prev => {
        // Defer the editor update to after React renders
        requestAnimationFrame(() => setEditorContent(prev));
        return prev;
      });
    }
    setViewMode(newMode);
  }, [getEditorContent, setEditorContent]);

  const handleSourceChange = useCallback((newSource: string) => {
    setSourceContent(newSource);
    // Save to disk
    handleEdit(newSource);
    // In split mode, also update the rich editor live
    const editor = editorRef.current;
    if (editor && !editor.isDestroyed) {
      if (fileTypeRef.current === 'md') {
        editor.commands.setContent(newSource, { contentType: 'markdown' });
      } else {
        editor.commands.setContent(newSource || '<p></p>');
      }
    }
  }, [handleEdit]);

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

  // Editor is ALWAYS mounted to preserve Tiptap state.
  // We use CSS display to hide it when not visible.
  const showRichEditor = viewMode === 'rich' || viewMode === 'split';
  const showSourceEditor = viewMode === 'source' || viewMode === 'split';

  return (
    <div className="notnotepad" style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100vh',
      overflow: 'hidden',
    }}>
      <Ribbon
        editor={editorInstance}
        fileType={fileType}
        viewMode={viewMode}
        onViewModeChange={handleViewModeChange}
        showInvisible={showInvisible}
        onToggleInvisible={() => setShowInvisible(!showInvisible)}
      />
      {fileType === 'txt' && <TxtBanner />}

      {viewMode === 'split' ? (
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
      ) : (
        <>
          {/* Rich editor — always mounted, hidden via CSS when in source mode */}
          <div style={{ display: showRichEditor ? 'flex' : 'none', flex: 1, overflow: 'hidden' }}>
            <Editor
              content={content}
              fileType={fileType}
              baseUri={baseUri}
              showInvisible={showInvisible}
              onEdit={handleEdit}
              onEditorReady={setEditorInstance}
            />
          </div>

          {/* Source editor */}
          {showSourceEditor && (
            <SourceEditor
              content={sourceContent}
              onChange={handleSourceChange}
            />
          )}
        </>
      )}

      <StatusBar editor={editorInstance} />
    </div>
  );
}
