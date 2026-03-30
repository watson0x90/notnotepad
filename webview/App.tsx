import React, { useState, useEffect, useCallback, useRef } from 'react';
import { getVsCodeApi } from './lib/vscodeApi';
import type { ExtensionMessage, WebviewMessage } from '@shared/protocol';
import Editor from './components/editor/Editor';
import Ribbon from './components/ribbon/Ribbon';
import TxtBanner from './components/panels/TxtBanner';
import StatusBar from './components/panels/StatusBar';
import SourceEditor from './components/panels/SourceEditor';
import FindReplaceBar from './components/editor/FindReplaceBar';
import OutlinePanel from './components/panels/OutlinePanel';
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
  const [showFindBar, setShowFindBar] = useState(false);
  const [showReplace, setShowReplace] = useState(false);
  const [fontSize, setFontSize] = useState(14);
  const [showOutline, setShowOutline] = useState(false);

  // Refs to avoid stale closures
  const editorRef = useRef<TiptapEditor | null>(null);
  const fileTypeRef = useRef(fileType);
  const sourceContentRef = useRef(sourceContent);
  const sourceDebounceRef = useRef<ReturnType<typeof setTimeout>>();
  const richSyncRef = useRef<ReturnType<typeof setTimeout>>();
  const viewModeRef = useRef(viewMode);
  const hasUserChangedView = useRef(false);

  useEffect(() => { editorRef.current = editorInstance; }, [editorInstance]);
  useEffect(() => { fileTypeRef.current = fileType; }, [fileType]);
  useEffect(() => { sourceContentRef.current = sourceContent; }, [sourceContent]);
  useEffect(() => { viewModeRef.current = viewMode; }, [viewMode]);

  // Flush source debounce on unmount
  useEffect(() => {
    return () => {
      if (sourceDebounceRef.current) {
        clearTimeout(sourceDebounceRef.current);
        // Flush pending save
        const msg: WebviewMessage = { type: 'edit', content: sourceContentRef.current };
        vscode.postMessage(msg);
      }
      if (richSyncRef.current) {
        clearTimeout(richSyncRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const handleMessage = (event: MessageEvent<ExtensionMessage>) => {
      const msg = event.data;
      switch (msg.type) {
        case 'init':
          setContent(msg.content);
          setSourceContent(msg.content);
          sourceContentRef.current = msg.content;
          setFileType(msg.fileType);
          setBaseUri(msg.baseUri);
          setReady(true);
          break;
        case 'update':
          setContent(msg.content);
          // Also update source content if in source/split mode
          setSourceContent(msg.content);
          break;
        case 'keyboard': {
          const editor = editorRef.current;
          if (!editor || editor.isDestroyed) break;
          switch (msg.command) {
            case 'selectAll': editor.commands.selectAll(); break;
            case 'copy': document.execCommand('copy'); break;
            case 'cut': document.execCommand('cut'); break;
            case 'paste': document.execCommand('paste'); break;
            case 'undo': editor.commands.undo(); break;
            case 'redo': editor.commands.redo(); break;
            case 'bold': editor.commands.toggleBold(); break;
            case 'italic': editor.commands.toggleItalic(); break;
            case 'underline': editor.commands.toggleUnderline(); break;
            case 'code': editor.commands.toggleCode(); break;
            case 'strike': editor.commands.toggleStrike(); break;
            case 'tab':
              if (editor.can().sinkListItem('listItem')) {
                editor.commands.sinkListItem('listItem');
              } else if (editor.can().sinkListItem('taskItem')) {
                editor.commands.sinkListItem('taskItem');
              }
              break;
            case 'shiftTab':
              if (editor.can().liftListItem('listItem')) {
                editor.commands.liftListItem('listItem');
              } else if (editor.can().liftListItem('taskItem')) {
                editor.commands.liftListItem('taskItem');
              }
              break;
            case 'find':
              setShowFindBar(true);
              setShowReplace(false);
              break;
            case 'replace':
              setShowFindBar(true);
              setShowReplace(true);
              break;
            case 'findNext':
            case 'findPrev':
              if (!showFindBar) {
                setShowFindBar(true);
                setShowReplace(false);
              }
              // The search input captures subsequent F3 presses via its onKeyDown
              break;
            case 'zoomIn':
              setFontSize(prev => Math.min(prev + 2, 32));
              break;
            case 'zoomOut':
              setFontSize(prev => Math.max(prev - 2, 8));
              break;
            case 'zoomReset':
              setFontSize(14);
              break;
          }
          break;
        }
        case 'settings': {
          const s = msg.settings as any;
          if (s.defaultViewMode && viewModeRef.current === 'rich' && !hasUserChangedView.current) {
            setViewMode(s.defaultViewMode);
            viewModeRef.current = s.defaultViewMode;
          }
          if (s.fontSize) setFontSize(s.fontSize);
          if (typeof s.showInvisibleCharacters === 'boolean') setShowInvisible(s.showInvisibleCharacters);
          break;
        }
        case 'requestExport': {
          const editor = editorRef.current;
          if (editor && !editor.isDestroyed) {
            const html = editor.getHTML();
            const exportMsg: WebviewMessage = { type: 'exportHtml', html };
            vscode.postMessage(exportMsg);
          }
          break;
        }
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

  // Get current content from the editor (always fresh via ref)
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

  const handleToggleInvisible = useCallback(() => setShowInvisible(prev => !prev), []);
  const handleToggleOutline = useCallback(() => setShowOutline(prev => !prev), []);

  const handleViewModeChange = useCallback((newMode: 'rich' | 'source' | 'split') => {
    hasUserChangedView.current = true;
    // When entering source or split, snapshot the editor content
    if (newMode === 'source' || newMode === 'split') {
      const currentContent = getEditorContent();
      setSourceContent(currentContent);
      sourceContentRef.current = currentContent;
    }
    // When leaving source-only mode back to rich, push source into editor.
    // In split mode the rich editor already has current content — don't overwrite.
    if (newMode === 'rich' && viewModeRef.current === 'source') {
      // Flush any pending source debounce
      if (sourceDebounceRef.current) {
        clearTimeout(sourceDebounceRef.current);
        sourceDebounceRef.current = undefined;
        handleEdit(sourceContentRef.current);
      }
      if (richSyncRef.current) {
        clearTimeout(richSyncRef.current);
        richSyncRef.current = undefined;
      }
      requestAnimationFrame(() => setEditorContent(sourceContentRef.current));
    }
    setViewMode(newMode);
  }, [getEditorContent, setEditorContent, handleEdit]);

  // Debounced source change handler — fixes C1
  const handleSourceChange = useCallback((newSource: string) => {
    setSourceContent(newSource);
    sourceContentRef.current = newSource;

    // Debounce save to disk (300ms, same as rich editor)
    if (sourceDebounceRef.current) {
      clearTimeout(sourceDebounceRef.current);
    }
    sourceDebounceRef.current = setTimeout(() => {
      handleEdit(newSource);
      sourceDebounceRef.current = undefined;
    }, 300);

    // Debounce rich editor sync in split mode (500ms, heavier operation)
    if (viewModeRef.current === 'split') {
      if (richSyncRef.current) {
        clearTimeout(richSyncRef.current);
      }
      richSyncRef.current = setTimeout(() => {
        const editor = editorRef.current;
        if (editor && !editor.isDestroyed) {
          if (fileTypeRef.current === 'md') {
            editor.commands.setContent(newSource, { contentType: 'markdown' });
          } else {
            editor.commands.setContent(newSource || '<p></p>');
          }
        }
        richSyncRef.current = undefined;
      }, 500);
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

  const showRichEditor = viewMode === 'rich' || viewMode === 'split';
  const showSourceEditor = viewMode === 'source' || viewMode === 'split';

  // C2 fix: Single Editor instance, always mounted. Layout varies by mode.
  return (
    <div className="notnotepad" style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100vh',
      overflow: 'hidden',
      '--editor-font-size': `${fontSize}px`,
    } as React.CSSProperties}>
      <Ribbon
        editor={editorInstance}
        fileType={fileType}
        viewMode={viewMode}
        onViewModeChange={handleViewModeChange}
        showInvisible={showInvisible}
        onToggleInvisible={handleToggleInvisible}
        showOutline={showOutline}
        onToggleOutline={handleToggleOutline}
      />
      {fileType === 'txt' && <TxtBanner />}
      {showFindBar && editorInstance && (
        <FindReplaceBar
          editor={editorInstance}
          showReplace={showReplace}
          onClose={() => setShowFindBar(false)}
        />
      )}

      {/* Main content area — wraps source + editor based on mode */}
      <div style={{
        display: 'flex',
        flex: 1,
        overflow: 'hidden',
      }}>
        {/* Outline panel */}
        {editorInstance && <OutlinePanel editor={editorInstance} visible={showOutline} />}

        {/* Source editor pane */}
        {showSourceEditor && (
          <SourceEditor
            content={sourceContent}
            onChange={handleSourceChange}
          />
        )}

        {/* Split divider */}
        {viewMode === 'split' && <div className="split-divider" />}

        {/* Rich editor — ALWAYS the same instance, hidden via CSS when in source-only mode */}
        <div style={{
          display: showRichEditor ? 'flex' : 'none',
          flex: 1,
          overflow: 'hidden',
        }}>
          <Editor
            content={content}
            fileType={fileType}
            baseUri={baseUri}
            showInvisible={showInvisible}
            onEdit={handleEdit}
            onEditorReady={setEditorInstance}
          />
        </div>
      </div>

      <StatusBar editor={editorInstance} fontSize={fontSize} />
    </div>
  );
}
