import React, { useEffect, useRef } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import type { Editor as TiptapEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Markdown } from '@tiptap/markdown';
import Underline from '@tiptap/extension-underline';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import { Table } from '@tiptap/extension-table';
import { TableRow } from '@tiptap/extension-table';
import { TableCell } from '@tiptap/extension-table';
import { TableHeader } from '@tiptap/extension-table';
import TextAlign from '@tiptap/extension-text-align';
import Superscript from '@tiptap/extension-superscript';
import Subscript from '@tiptap/extension-subscript';
import Highlight from '@tiptap/extension-highlight';
import CharacterCount from '@tiptap/extension-character-count';
import '../styles/editor.css';

function textToHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .split('\n')
    .map(line => `<p>${line || '<br>'}</p>`)
    .join('');
}

interface EditorProps {
  content: string;
  fileType: 'md' | 'txt';
  onEdit: (content: string) => void;
  onEditorReady?: (editor: TiptapEditor) => void;
}

const baseExtensions = [
  StarterKit.configure({
    heading: { levels: [1, 2, 3, 4] },
  }),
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
  Image.configure({
    inline: false,
    allowBase64: false,
  }),
  CharacterCount,
];

export default function Editor({ content, fileType, onEdit, onEditorReady }: EditorProps) {
  const debounceTimer = useRef<ReturnType<typeof setTimeout>>();
  const isExternalUpdate = useRef(false);

  const extensions = fileType === 'md'
    ? [
        ...baseExtensions,
        Markdown.configure({
          html: false,
          transformPastedText: true,
          transformCopiedText: true,
        }),
      ]
    : baseExtensions;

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
        const output = fileType === 'md'
          ? editor.getMarkdown()
          : editor.getText();
        onEdit(output);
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

    const currentContent = fileType === 'md'
      ? editor.getMarkdown()
      : editor.getText();

    if (currentContent !== content) {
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
        const output = fileType === 'md'
          ? editor.getMarkdown()
          : editor.getText();
        onEdit(output);
      }
    };

    window.addEventListener('keydown', handleKeydown);
    return () => window.removeEventListener('keydown', handleKeydown);
  }, [editor, fileType, onEdit]);

  // Cleanup debounce timer
  useEffect(() => {
    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
    };
  }, []);

  return (
    <div className="editor-container">
      <EditorContent editor={editor} />
    </div>
  );
}
