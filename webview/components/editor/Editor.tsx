import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import type { Editor as TiptapEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Markdown } from '@tiptap/markdown';
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import { common, createLowlight } from 'lowlight';
import Underline from '@tiptap/extension-underline';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { ImageNodeView, setImageBaseUri } from '../../extensions/imageNodeView';
import { Table } from '@tiptap/extension-table';
import { TableRow } from '@tiptap/extension-table';
import { TableCell } from '@tiptap/extension-table';
import { TableHeader } from '@tiptap/extension-table';
import TextAlign from '@tiptap/extension-text-align';
import Superscript from '@tiptap/extension-superscript';
import Subscript from '@tiptap/extension-subscript';
import Highlight from '@tiptap/extension-highlight';
import CharacterCount from '@tiptap/extension-character-count';
import Typography from '@tiptap/extension-typography';
import Placeholder from '@tiptap/extension-placeholder';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import { Color } from '@tiptap/extension-color';
import { TextStyle } from '@tiptap/extension-text-style';
import Mathematics from '@tiptap/extension-mathematics';
import InvisibleCharacters from '@tiptap/extension-invisible-characters';
import 'katex/dist/katex.min.css';
import { textToHtml } from '../../lib/textToHtml';
import { FileBrowserExtension } from '../suggestions/fileBrowserExtension';
import { fileBrowserSuggestion } from '../suggestions/fileBrowserSuggestion';
import { SlashCommandExtension } from '../suggestions/slashCommandExtension';
import { slashCommandSuggestion } from '../suggestions/slashCommandSuggestion';
import BubbleToolbar from './BubbleToolbar';
import ContextMenu from './ContextMenu';
import TableToolbar from './TableToolbar';
import { CodeBlockNodeView } from '../../extensions/codeBlockNodeView';
import { getVsCodeApi } from '../../lib/vscodeApi';
import type { WebviewMessage } from '@shared/protocol';

const vscode = getVsCodeApi();

interface EditorProps {
  content: string;
  fileType: 'md' | 'txt';
  baseUri: string;
  showInvisible: boolean;
  onEdit: (content: string) => void;
  onEditorReady?: (editor: TiptapEditor) => void;
}

const lowlight = createLowlight(common);

const baseExtensions = [
  StarterKit.configure({
    heading: { levels: [1, 2, 3, 4] },
    codeBlock: false, // replaced by CodeBlockLowlight
  }),
  CodeBlockLowlight.extend({
    addNodeView() {
      return ReactNodeViewRenderer(CodeBlockNodeView);
    },
  }).configure({ lowlight }),
  Underline,
  Superscript,
  Subscript,
  Highlight.configure({ multicolor: false }),
  Link.configure({
    openOnClick: false,
    HTMLAttributes: { rel: 'noopener noreferrer' },
  }),
  Table.configure({ resizable: true }),
  TableRow,
  TableCell,
  TableHeader,
  TextAlign.configure({
    types: ['heading', 'paragraph'],
  }),
  Image.extend({
    addNodeView() {
      return ReactNodeViewRenderer(ImageNodeView);
    },
  }).configure({
    inline: false,
    allowBase64: false,
  }),
  CharacterCount,
  Typography,
  Placeholder.configure({
    placeholder: 'Start writing...',
  }),
  TaskList,
  TaskItem.configure({
    nested: true,
  }),
  TextStyle,
  Color,
  Mathematics,
  InvisibleCharacters,
  FileBrowserExtension.configure({
    suggestion: fileBrowserSuggestion,
  }),
  SlashCommandExtension.configure({
    suggestion: slashCommandSuggestion,
  }),
];

export default function Editor({ content, fileType, baseUri, showInvisible, onEdit, onEditorReady }: EditorProps) {
  // Set the base URI for image resolution
  useEffect(() => {
    if (baseUri) {
      setImageBaseUri(baseUri);
    }
  }, [baseUri]);
  const debounceTimer = useRef<ReturnType<typeof setTimeout>>();
  const isExternalUpdate = useRef(false);
  const lastExternalContent = useRef<string>(content);

  // Refs to avoid stale closures in callbacks created once by useEditor
  const fileTypeRef = useRef(fileType);
  const onEditRef = useRef(onEdit);
  useEffect(() => { fileTypeRef.current = fileType; }, [fileType]);
  useEffect(() => { onEditRef.current = onEdit; }, [onEdit]);

  const extensions = useMemo(() => fileType === 'md'
    ? [
        ...baseExtensions,
        Markdown.configure({
          html: false,
          transformPastedText: true,
          transformCopiedText: true,
        }),
      ]
    : baseExtensions, [fileType]);

  const editor = useEditor({
    extensions,
    content: fileType === 'md' ? content : textToHtml(content),
    contentType: fileType === 'md' ? 'markdown' : undefined,
    immediatelyRender: true,
    onUpdate: ({ editor }) => {
      if (isExternalUpdate.current) {
        isExternalUpdate.current = false;
        return;
      }

      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }

      debounceTimer.current = setTimeout(() => {
        const output = fileTypeRef.current === 'md'
          ? editor.getMarkdown()
          : editor.getText();
        onEditRef.current(output);
      }, 300);
    },
  });

  // Expose editor instance to parent
  useEffect(() => {
    if (editor && onEditorReady) {
      onEditorReady(editor);
    }
  }, [editor, onEditorReady]);

  // Handle external content updates
  useEffect(() => {
    if (!editor || editor.isDestroyed) return;

    // Compare against last-received external content, not re-serialized editor content
    if (content !== lastExternalContent.current) {
      lastExternalContent.current = content;
      isExternalUpdate.current = true;
      if (fileType === 'md') {
        editor.commands.setContent(content, { contentType: 'markdown' });
      } else {
        editor.commands.setContent(textToHtml(content));
      }
    }
  }, [content, editor, fileType]);

  // Flush on Ctrl+S
  useEffect(() => {
    const handleKeydown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's' && editor && !editor.isDestroyed) {
        if (debounceTimer.current) {
          clearTimeout(debounceTimer.current);
        }
        const output = fileTypeRef.current === 'md'
          ? editor.getMarkdown()
          : editor.getText();
        onEditRef.current(output);
      }
    };

    window.addEventListener('keydown', handleKeydown);
    return () => window.removeEventListener('keydown', handleKeydown);
  }, [editor]);

  // Flush debounce on unmount to prevent data loss
  useEffect(() => {
    return () => {
      if (debounceTimer.current && editor && !editor.isDestroyed) {
        clearTimeout(debounceTimer.current);
        const output = fileTypeRef.current === 'md'
          ? editor.getMarkdown()
          : editor.getText();
        onEditRef.current(output);
      }
    };
  }, [editor]);

  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);

  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY });
  }, []);

  const handleContainerClick = useCallback((e: React.MouseEvent) => {
    // If clicking empty space below content, focus editor at end
    if (editor && !editor.isDestroyed && e.target === e.currentTarget) {
      editor.commands.focus('end');
    }
  }, [editor]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    const files = e.dataTransfer?.files;
    if (!files || files.length === 0) return;

    const imageTypes = ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/svg+xml'];
    const imageFile = Array.from(files).find(f => imageTypes.includes(f.type));
    if (!imageFile) return;

    e.preventDefault();
    e.stopPropagation();

    // Try to read the file — may fail in VS Code webview due to Electron security restrictions
    try {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        if (!result || !result.includes(',')) return;
        const base64 = result.split(',')[1];
        const msg: WebviewMessage = { type: 'dropImage', fileName: imageFile.name, data: base64 };
        vscode.postMessage(msg);
      };
      reader.onerror = () => {
        // Silently fail — VS Code webview may not support file reading from drops
      };
      reader.readAsDataURL(imageFile);
    } catch {
      // Drop not supported in this environment
    }
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    const hasFiles = e.dataTransfer?.types.includes('Files');
    if (hasFiles) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
    }
  }, []);

  return (
    <div className={`editor-container ${showInvisible ? 'show-invisible' : ''}`} onClick={handleContainerClick} onContextMenu={handleContextMenu} onDrop={handleDrop} onDragOver={handleDragOver}>
      <EditorContent editor={editor} />
      {editor && <TableToolbar editor={editor} />}
      {editor && <BubbleToolbar editor={editor} />}
      {contextMenu && editor && (
        <ContextMenu
          editor={editor}
          x={contextMenu.x}
          y={contextMenu.y}
          onClose={() => setContextMenu(null)}
        />
      )}
    </div>
  );
}
