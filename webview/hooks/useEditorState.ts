import { useState, useEffect, useCallback } from 'react';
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

export function useEditorState(editor: Editor | null): EditorState {
  const [state, setState] = useState<EditorState>(defaultState);

  const updateState = useCallback(() => {
    if (!editor || editor.isDestroyed) {
      setState(defaultState);
      return;
    }

    const headingAttrs = editor.getAttributes('heading');
    const alignAttrs = editor.getAttributes('paragraph').textAlign
      || editor.getAttributes('heading').textAlign
      || 'left';

    setState({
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
    });
  }, [editor]);

  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    editor.on('selectionUpdate', updateState);
    editor.on('transaction', updateState);
    updateState();
    return () => {
      editor.off('selectionUpdate', updateState);
      editor.off('transaction', updateState);
    };
  }, [editor, updateState]);

  return state;
}
