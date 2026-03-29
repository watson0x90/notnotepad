import React, { useCallback, useState } from 'react';
import type { Editor } from '@tiptap/react';
import { useEditorState } from '../hooks/useEditorState';
import LinkPopover from './LinkPopover';
import TablePicker from './TablePicker';
import ImageDialog from './ImageDialog';
import '../styles/ribbon.css';

interface RibbonProps {
  editor: Editor | null;
  fileType: 'md' | 'txt';
}

export default function Ribbon({ editor, fileType }: RibbonProps) {
  const state = useEditorState(editor);
  const [showLinkPopover, setShowLinkPopover] = useState(false);
  const [showTablePicker, setShowTablePicker] = useState(false);
  const [showImageDialog, setShowImageDialog] = useState(false);

  const run = useCallback(
    (command: (e: Editor) => void) => {
      if (editor && !editor.isDestroyed) {
        command(editor);
        editor.commands.focus();
      }
    },
    [editor]
  );

  if (!editor) return null;

  const currentBlock = state.codeBlock
    ? 'Code Block'
    : state.heading
      ? `Heading ${state.heading.level}`
      : 'Paragraph';

  return (
    <div className="ribbon">
      {/* Row 1 */}
      <div className="ribbon-row">
        <div className="ribbon-group">
          <select className="ribbon-select" value={currentBlock}
            onChange={(e) => {
              const val = e.target.value;
              run((ed) => {
                if (val === 'Paragraph') ed.chain().setParagraph().run();
                else if (val === 'Code Block') ed.chain().setCodeBlock().run();
                else if (val.startsWith('Heading')) {
                  const level = parseInt(val.split(' ')[1]) as 1 | 2 | 3 | 4;
                  ed.chain().setHeading({ level }).run();
                }
              });
            }}>
            <option>Paragraph</option>
            <option>Heading 1</option>
            <option>Heading 2</option>
            <option>Heading 3</option>
            <option>Heading 4</option>
            <option>Code Block</option>
          </select>
        </div>
        <div className="ribbon-divider" />
        <div className="ribbon-group">
          <button className={`ribbon-btn ${state.bold ? 'active' : ''}`} title="Bold (Ctrl+B)" onClick={() => run((e) => e.chain().toggleBold().run())}><strong>B</strong></button>
          <button className={`ribbon-btn ${state.italic ? 'active' : ''}`} title="Italic (Ctrl+I)" onClick={() => run((e) => e.chain().toggleItalic().run())}><em>I</em></button>
          <button className={`ribbon-btn ${state.underline ? 'active' : ''}`} title="Underline (Ctrl+U)" onClick={() => run((e) => e.chain().toggleUnderline().run())}><span style={{ textDecoration: 'underline' }}>U</span></button>
          <button className={`ribbon-btn ${state.strike ? 'active' : ''}`} title="Strikethrough" onClick={() => run((e) => e.chain().toggleStrike().run())}><span style={{ textDecoration: 'line-through' }}>S</span></button>
          <button className={`ribbon-btn ${state.code ? 'active' : ''}`} title="Inline Code (Ctrl+E)" onClick={() => run((e) => e.chain().toggleCode().run())}><span style={{ fontFamily: 'monospace', fontSize: '11px' }}>&lt;/&gt;</span></button>
          <button className={`ribbon-btn ${state.superscript ? 'active' : ''}`} title="Superscript" onClick={() => run((e) => e.chain().toggleSuperscript().run())}>X<sup>2</sup></button>
          <button className={`ribbon-btn ${state.subscript ? 'active' : ''}`} title="Subscript" onClick={() => run((e) => e.chain().toggleSubscript().run())}>X<sub>2</sub></button>
        </div>
        <div className="ribbon-divider" />
        <div className="ribbon-group">
          <button className={`ribbon-btn ${state.heading && state.heading.level === 1 ? 'active' : ''}`} title="Heading 1" onClick={() => run((e) => e.chain().toggleHeading({ level: 1 }).run())}><strong>H1</strong></button>
          <button className={`ribbon-btn ${state.heading && state.heading.level === 2 ? 'active' : ''}`} title="Heading 2" onClick={() => run((e) => e.chain().toggleHeading({ level: 2 }).run())}><strong>H2</strong></button>
          <button className={`ribbon-btn ${state.heading && state.heading.level === 3 ? 'active' : ''}`} title="Heading 3" onClick={() => run((e) => e.chain().toggleHeading({ level: 3 }).run())}><strong>H3</strong></button>
        </div>
        <div className="ribbon-spacer" />
        <div className="ribbon-group">
          <button className="ribbon-btn" title="Undo (Ctrl+Z)" disabled={!state.canUndo} onClick={() => run((e) => e.chain().undo().run())}>↩</button>
          <button className="ribbon-btn" title="Redo (Ctrl+Shift+Z)" disabled={!state.canRedo} onClick={() => run((e) => e.chain().redo().run())}>↪</button>
        </div>
      </div>
      {/* Row 2 */}
      <div className="ribbon-row">
        <div className="ribbon-group">
          <button className={`ribbon-btn ${state.bulletList ? 'active' : ''}`} title="Bullet List" onClick={() => run((e) => e.chain().toggleBulletList().run())}>•</button>
          <button className={`ribbon-btn ${state.orderedList ? 'active' : ''}`} title="Ordered List" onClick={() => run((e) => e.chain().toggleOrderedList().run())}>1.</button>
          <button className={`ribbon-btn ${state.blockquote ? 'active' : ''}`} title="Blockquote" onClick={() => run((e) => e.chain().toggleBlockquote().run())}>❝</button>
          <button className="ribbon-btn" title="Horizontal Rule" onClick={() => run((e) => e.chain().setHorizontalRule().run())}>—</button>
        </div>
        <div className="ribbon-divider" />
        <div className="ribbon-group" style={{ position: 'relative' }}>
          <button className={`ribbon-btn ribbon-btn-label ${state.link ? 'active' : ''}`} title="Insert Link" onClick={() => setShowLinkPopover(!showLinkPopover)}>🔗 Link</button>
          {showLinkPopover && <LinkPopover editor={editor} onClose={() => setShowLinkPopover(false)} />}
          <button className={`ribbon-btn ribbon-btn-label ${state.codeBlock ? 'active' : ''}`} title="Code Block" onClick={() => run((e) => e.chain().toggleCodeBlock().run())}>{'{ } Code'}</button>
          <button className="ribbon-btn ribbon-btn-label" title="Insert Table" onClick={() => setShowTablePicker(!showTablePicker)} style={{ position: 'relative' }}>⊞ Table</button>
          {showTablePicker && <TablePicker editor={editor} onClose={() => setShowTablePicker(false)} />}
          <button className="ribbon-btn ribbon-btn-label" title="Insert Image" onClick={() => setShowImageDialog(!showImageDialog)}>🖼 Image</button>
          {showImageDialog && <ImageDialog editor={editor} fileType={fileType} onClose={() => setShowImageDialog(false)} />}
        </div>
        <div className="ribbon-divider" />
        <div className="ribbon-group">
          <button className={`ribbon-btn ${state.textAlign === 'left' ? 'active' : ''}`} title="Align Left" onClick={() => run((e) => e.chain().setTextAlign('left').run())}>◂</button>
          <button className={`ribbon-btn ${state.textAlign === 'center' ? 'active' : ''}`} title="Align Center" onClick={() => run((e) => e.chain().setTextAlign('center').run())}>☰</button>
          <button className={`ribbon-btn ${state.textAlign === 'right' ? 'active' : ''}`} title="Align Right" onClick={() => run((e) => e.chain().setTextAlign('right').run())}>▸</button>
          <button className={`ribbon-btn ${state.textAlign === 'justify' ? 'active' : ''}`} title="Justify" onClick={() => run((e) => e.chain().setTextAlign('justify').run())}>☱</button>
        </div>
      </div>
    </div>
  );
}
