import { useState, useEffect, useCallback, useRef } from 'react';
import type { Editor } from '@tiptap/react';

export interface EditorState {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
  code: boolean;
  superscript: boolean;
  subscript: boolean;
  highlight: boolean;
  link: boolean;
  heading: false | { level: number };
  bulletList: boolean;
  orderedList: boolean;
  blockquote: boolean;
  codeBlock: boolean;
  table: boolean;
  taskList: boolean;
  textAlign: 'left' | 'center' | 'right' | 'justify';
  canUndo: boolean;
  canRedo: boolean;
}

const defaultState: EditorState = {
  bold: false, italic: false, underline: false, strike: false,
  code: false, superscript: false, subscript: false, highlight: false,
  link: false, heading: false, bulletList: false, orderedList: false,
  blockquote: false, codeBlock: false, table: false, taskList: false,
  textAlign: 'left', canUndo: false, canRedo: false,
};

function statesEqual(a: EditorState, b: EditorState): boolean {
  return (
    a.bold === b.bold &&
    a.italic === b.italic &&
    a.underline === b.underline &&
    a.strike === b.strike &&
    a.code === b.code &&
    a.superscript === b.superscript &&
    a.subscript === b.subscript &&
    a.highlight === b.highlight &&
    a.link === b.link &&
    a.bulletList === b.bulletList &&
    a.orderedList === b.orderedList &&
    a.blockquote === b.blockquote &&
    a.codeBlock === b.codeBlock &&
    a.table === b.table &&
    a.taskList === b.taskList &&
    a.textAlign === b.textAlign &&
    a.canUndo === b.canUndo &&
    a.canRedo === b.canRedo &&
    (a.heading === b.heading ||
      (typeof a.heading === 'object' && typeof b.heading === 'object' &&
        a.heading !== false && b.heading !== false &&
        a.heading.level === b.heading.level))
  );
}

export function useEditorState(editor: Editor | null): EditorState {
  const [state, setState] = useState<EditorState>(defaultState);
  const rafRef = useRef<number | null>(null);

  const updateState = useCallback(() => {
    if (rafRef.current !== null) return; // already scheduled
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      if (!editor || editor.isDestroyed) {
        setState(defaultState);
        return;
      }

      const headingAttrs = editor.getAttributes('heading');
      const alignAttrs = editor.getAttributes('paragraph').textAlign
        || editor.getAttributes('heading').textAlign
        || 'left';

      const next: EditorState = {
        bold: editor.isActive('bold'),
        italic: editor.isActive('italic'),
        underline: editor.isActive('underline'),
        strike: editor.isActive('strike'),
        code: editor.isActive('code'),
        superscript: editor.isActive('superscript'),
        subscript: editor.isActive('subscript'),
        highlight: editor.isActive('highlight'),
        link: editor.isActive('link'),
        heading: editor.isActive('heading') ? { level: headingAttrs.level as number } : false,
        bulletList: editor.isActive('bulletList'),
        orderedList: editor.isActive('orderedList'),
        blockquote: editor.isActive('blockquote'),
        codeBlock: editor.isActive('codeBlock'),
        table: editor.isActive('table'),
        taskList: editor.isActive('taskList'),
        textAlign: alignAttrs as EditorState['textAlign'],
        canUndo: editor.can().undo(),
        canRedo: editor.can().redo(),
      };

      setState(prev => statesEqual(prev, next) ? prev : next);
    });
  }, [editor]);

  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    editor.on('transaction', updateState);
    updateState();
    return () => {
      editor.off('transaction', updateState);
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [editor, updateState]);

  return state;
}
