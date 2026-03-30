import React, { useCallback, useState } from 'react';
import type { Editor } from '@tiptap/react';
import { useEditorState } from '../../hooks/useEditorState';
import LinkPopover from './LinkPopover';
import TablePicker from './TablePicker';
import ImageDialog from './ImageDialog';
import EmojiPicker from './EmojiPicker';
import ExportMenu from './ExportMenu';
import '../../styles/ribbon.css';

interface RibbonProps {
  editor: Editor | null;
  fileType: 'md' | 'txt';
  viewMode: 'rich' | 'source' | 'split';
  onViewModeChange: (mode: 'rich' | 'source' | 'split') => void;
  showInvisible: boolean;
  onToggleInvisible: () => void;
  showOutline: boolean;
  onToggleOutline: () => void;
}

// Standard toolbar icons (16x16 paths)
const icons = {
  bold:        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M4 2.5h4.5a2.5 2.5 0 0 1 0 5H4zm0 5h5a2.5 2.5 0 0 1 0 5H4z"/></svg>,
  italic:      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><line x1="10" y1="3" x2="6" y2="13"/><line x1="7" y1="3" x2="11" y2="3"/><line x1="5" y1="13" x2="9" y2="13"/></svg>,
  underline:   <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 3v4.5a4 4 0 0 0 8 0V3"/><line x1="3" y1="14" x2="13" y2="14"/></svg>,
  strike:      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><line x1="3" y1="8" x2="13" y2="8"/><path d="M10.5 5.5C10.5 4.1 9.4 3 8 3S5.5 4.1 5.5 5.5c0 1 .5 1.5 2.5 2.5s2.5 1.5 2.5 2.5c0 1.4-1.1 2.5-2.5 2.5s-2.5-1.1-2.5-2.5"/></svg>,
  code:        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><polyline points="5,4 1,8 5,12"/><polyline points="11,4 15,8 11,12"/></svg>,
  superscript: <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3"><path d="M2 14L9 5M9 14L2 5"/><text x="11" y="7" fill="currentColor" stroke="none" fontSize="7" fontWeight="bold">2</text></svg>,
  subscript:   <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3"><path d="M2 14L9 5M9 14L2 5"/><text x="11" y="15" fill="currentColor" stroke="none" fontSize="7" fontWeight="bold">2</text></svg>,
  h1:          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><text x="0" y="13" fontSize="12" fontWeight="bold" fontFamily="sans-serif">H1</text></svg>,
  h2:          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><text x="0" y="13" fontSize="12" fontWeight="bold" fontFamily="sans-serif">H2</text></svg>,
  h3:          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><text x="0" y="13" fontSize="12" fontWeight="bold" fontFamily="sans-serif">H3</text></svg>,
  bulletList:  <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" stroke="currentColor" strokeWidth="1.2"><circle cx="2.5" cy="4" r="1.2" stroke="none"/><circle cx="2.5" cy="8" r="1.2" stroke="none"/><circle cx="2.5" cy="12" r="1.2" stroke="none"/><line x1="6" y1="4" x2="14" y2="4"/><line x1="6" y1="8" x2="14" y2="8"/><line x1="6" y1="12" x2="14" y2="12"/></svg>,
  orderedList: <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" stroke="currentColor" strokeWidth="1.2"><text x="0.5" y="6" fontSize="6" stroke="none" fontFamily="sans-serif">1.</text><text x="0.5" y="10.5" fontSize="6" stroke="none" fontFamily="sans-serif">2.</text><text x="0.5" y="14.5" fontSize="6" stroke="none" fontFamily="sans-serif">3.</text><line x1="6" y1="4" x2="14" y2="4"/><line x1="6" y1="8" x2="14" y2="8"/><line x1="6" y1="12" x2="14" y2="12"/></svg>,
  blockquote:  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2"><line x1="2" y1="3" x2="2" y2="13"/><line x1="6" y1="5" x2="14" y2="5"/><line x1="6" y1="8" x2="12" y2="8"/><line x1="6" y1="11" x2="10" y2="11"/></svg>,
  hrule:       <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><line x1="1" y1="8" x2="15" y2="8"/></svg>,
  link:        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M6.5 9.5a3 3 0 0 0 4.2.3l2-2a3 3 0 0 0-4.2-4.2L7.3 4.8"/><path d="M9.5 6.5a3 3 0 0 0-4.2-.3l-2 2a3 3 0 0 0 4.2 4.2l1.2-1.2"/></svg>,
  codeBlock:   <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3"><rect x="1.5" y="1.5" width="13" height="13" rx="2"/><polyline points="5,5.5 3,8 5,10.5"/><polyline points="11,5.5 13,8 11,10.5"/></svg>,
  table:       <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3"><rect x="1.5" y="2.5" width="13" height="11" rx="1.5"/><line x1="1.5" y1="6" x2="14.5" y2="6"/><line x1="1.5" y1="10" x2="14.5" y2="10"/><line x1="6" y1="2.5" x2="6" y2="13.5"/><line x1="10.5" y1="2.5" x2="10.5" y2="13.5"/></svg>,
  image:       <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3"><rect x="1.5" y="2.5" width="13" height="11" rx="1.5"/><circle cx="5" cy="6" r="1.3"/><path d="M1.5 11l3.5-3.5L8 10.5l2.5-2.5 4 4"/></svg>,
  alignLeft:   <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><line x1="2" y1="3" x2="14" y2="3"/><line x1="2" y1="6.5" x2="10" y2="6.5"/><line x1="2" y1="10" x2="14" y2="10"/><line x1="2" y1="13.5" x2="10" y2="13.5"/></svg>,
  alignCenter: <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><line x1="2" y1="3" x2="14" y2="3"/><line x1="4" y1="6.5" x2="12" y2="6.5"/><line x1="2" y1="10" x2="14" y2="10"/><line x1="4" y1="13.5" x2="12" y2="13.5"/></svg>,
  alignRight:  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><line x1="2" y1="3" x2="14" y2="3"/><line x1="6" y1="6.5" x2="14" y2="6.5"/><line x1="2" y1="10" x2="14" y2="10"/><line x1="6" y1="13.5" x2="14" y2="13.5"/></svg>,
  alignJustify:<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><line x1="2" y1="3" x2="14" y2="3"/><line x1="2" y1="6.5" x2="14" y2="6.5"/><line x1="2" y1="10" x2="14" y2="10"/><line x1="2" y1="13.5" x2="14" y2="13.5"/></svg>,
  taskList:    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3"><rect x="1.5" y="2" width="3" height="3" rx="0.5"/><rect x="1.5" y="6.5" width="3" height="3" rx="0.5"/><rect x="1.5" y="11" width="3" height="3" rx="0.5"/><line x1="7" y1="3.5" x2="14" y2="3.5"/><line x1="7" y1="8" x2="14" y2="8"/><line x1="7" y1="12.5" x2="14" y2="12.5"/><polyline points="2.2,3.8 3,4.5 4,2.8" strokeWidth="1.2"/></svg>,
  emoji:       <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3"><circle cx="8" cy="8" r="6.5"/><circle cx="5.5" cy="6.5" r="0.8" fill="currentColor" stroke="none"/><circle cx="10.5" cy="6.5" r="0.8" fill="currentColor" stroke="none"/><path d="M5.5 10c.8 1.2 2.5 1.5 3.5 1.2.5-.2.9-.5 1.2-.9" strokeLinecap="round"/></svg>,
  exportIcon:  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3"><path d="M8 2v8"/><polyline points="4,6 8,2 12,6"/><path d="M2 10v3a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-3"/></svg>,
  undo:        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 7h7a3 3 0 0 1 0 6H8"/><polyline points="6,4 3,7 6,10"/></svg>,
  redo:        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M13 7H6a3 3 0 0 0 0 6h2"/><polyline points="10,4 13,7 10,10"/></svg>,
  invisibleChars: <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" stroke="none"><text x="3" y="13" fontSize="14" fontFamily="monospace">¶</text></svg>,
  viewRich:    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3"><rect x="1.5" y="2.5" width="13" height="11" rx="1.5"/><line x1="4" y1="6" x2="12" y2="6"/><line x1="4" y1="9" x2="10" y2="9"/></svg>,
  viewSource:  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3"><rect x="1.5" y="2.5" width="13" height="11" rx="1.5"/><polyline points="5,6 3,8 5,10"/><polyline points="11,6 13,8 11,10"/></svg>,
  viewSplit:   <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3"><rect x="1.5" y="2.5" width="13" height="11" rx="1.5"/><line x1="8" y1="2.5" x2="8" y2="13.5"/></svg>,
  outline:     <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3"><line x1="2" y1="3" x2="14" y2="3"/><line x1="4" y1="6.5" x2="14" y2="6.5"/><line x1="4" y1="10" x2="14" y2="10"/><line x1="2" y1="13.5" x2="14" y2="13.5"/></svg>,
};

export default function Ribbon({ editor, fileType, viewMode, onViewModeChange, showInvisible, onToggleInvisible, showOutline, onToggleOutline }: RibbonProps) {
  const state = useEditorState(editor);
  const [showLinkPopover, setShowLinkPopover] = useState(false);
  const [showTablePicker, setShowTablePicker] = useState(false);
  const [showImageDialog, setShowImageDialog] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);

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
      <div className="ribbon-row">
        {/* Block type selector */}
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

        {/* Inline formatting */}
        <div className="ribbon-group">
          <button className={`ribbon-btn ${state.bold ? 'active' : ''}`} title="Bold (Ctrl+B)" onClick={() => run((e) => e.chain().toggleBold().run())}>{icons.bold}</button>
          <button className={`ribbon-btn ${state.italic ? 'active' : ''}`} title="Italic (Ctrl+I)" onClick={() => run((e) => e.chain().toggleItalic().run())}>{icons.italic}</button>
          <button className={`ribbon-btn ${state.underline ? 'active' : ''}`} title="Underline (Ctrl+U)" onClick={() => run((e) => e.chain().toggleUnderline().run())}>{icons.underline}</button>
          <button className={`ribbon-btn ${state.strike ? 'active' : ''}`} title="Strikethrough (Ctrl+Shift+X)" onClick={() => run((e) => e.chain().toggleStrike().run())}>{icons.strike}</button>
          <button className={`ribbon-btn ${state.code ? 'active' : ''}`} title="Inline Code (Ctrl+E)" onClick={() => run((e) => e.chain().toggleCode().run())}>{icons.code}</button>
          <button className={`ribbon-btn ${state.superscript ? 'active' : ''}`} title="Superscript" onClick={() => run((e) => e.chain().toggleSuperscript().run())}>{icons.superscript}</button>
          <button className={`ribbon-btn ${state.subscript ? 'active' : ''}`} title="Subscript" onClick={() => run((e) => e.chain().toggleSubscript().run())}>{icons.subscript}</button>
        </div>
        <div className="ribbon-divider" />

        {/* Headings */}
        <div className="ribbon-group">
          <button className={`ribbon-btn ${state.heading && state.heading.level === 1 ? 'active' : ''}`} title="Heading 1" onClick={() => run((e) => e.chain().toggleHeading({ level: 1 }).run())}>{icons.h1}</button>
          <button className={`ribbon-btn ${state.heading && state.heading.level === 2 ? 'active' : ''}`} title="Heading 2" onClick={() => run((e) => e.chain().toggleHeading({ level: 2 }).run())}>{icons.h2}</button>
          <button className={`ribbon-btn ${state.heading && state.heading.level === 3 ? 'active' : ''}`} title="Heading 3" onClick={() => run((e) => e.chain().toggleHeading({ level: 3 }).run())}>{icons.h3}</button>
        </div>
        <div className="ribbon-divider" />

        {/* Lists & blocks */}
        <div className="ribbon-group">
          <button className={`ribbon-btn ${state.bulletList ? 'active' : ''}`} title="Bullet List" onClick={() => run((e) => e.chain().toggleBulletList().run())}>{icons.bulletList}</button>
          <button className={`ribbon-btn ${state.orderedList ? 'active' : ''}`} title="Ordered List" onClick={() => run((e) => e.chain().toggleOrderedList().run())}>{icons.orderedList}</button>
          <button className={`ribbon-btn ${state.taskList ? 'active' : ''}`} title="Task List" onClick={() => run((e) => e.chain().toggleTaskList().run())}>{icons.taskList}</button>
          <button className={`ribbon-btn ${state.blockquote ? 'active' : ''}`} title="Blockquote" onClick={() => run((e) => e.chain().toggleBlockquote().run())}>{icons.blockquote}</button>
          <button className="ribbon-btn" title="Horizontal Rule" onClick={() => run((e) => e.chain().setHorizontalRule().run())}>{icons.hrule}</button>
        </div>
        <div className="ribbon-divider" />

        {/* Insert */}
        <div className="ribbon-group" style={{ position: 'relative' }}>
          <button className={`ribbon-btn ${state.link ? 'active' : ''}`} title="Insert Link" onClick={() => setShowLinkPopover(!showLinkPopover)}>{icons.link}</button>
          {showLinkPopover && <LinkPopover editor={editor} onClose={() => setShowLinkPopover(false)} />}
          <button className={`ribbon-btn ${state.codeBlock ? 'active' : ''}`} title="Code Block" onClick={() => run((e) => e.chain().toggleCodeBlock().run())}>{icons.codeBlock}</button>
          <button className="ribbon-btn" title="Insert Table" onClick={() => setShowTablePicker(!showTablePicker)}>{icons.table}</button>
          {showTablePicker && <TablePicker editor={editor} onClose={() => setShowTablePicker(false)} />}
          <button className="ribbon-btn" title="Insert Image" onClick={() => setShowImageDialog(!showImageDialog)}>{icons.image}</button>
          {showImageDialog && <ImageDialog editor={editor} fileType={fileType} onClose={() => setShowImageDialog(false)} />}
        </div>
        <div className="ribbon-divider" />

        {/* Alignment */}
        <div className="ribbon-group">
          <button className={`ribbon-btn ${state.textAlign === 'left' ? 'active' : ''}`} title="Align Left" onClick={() => run((e) => e.chain().setTextAlign('left').run())}>{icons.alignLeft}</button>
          <button className={`ribbon-btn ${state.textAlign === 'center' ? 'active' : ''}`} title="Align Center" onClick={() => run((e) => e.chain().setTextAlign('center').run())}>{icons.alignCenter}</button>
          <button className={`ribbon-btn ${state.textAlign === 'right' ? 'active' : ''}`} title="Align Right" onClick={() => run((e) => e.chain().setTextAlign('right').run())}>{icons.alignRight}</button>
          <button className={`ribbon-btn ${state.textAlign === 'justify' ? 'active' : ''}`} title="Justify" onClick={() => run((e) => e.chain().setTextAlign('justify').run())}>{icons.alignJustify}</button>
        </div>
        <div className="ribbon-divider" />

        {/* Text Color */}
        <div className="ribbon-group">
          <input type="color" className="ribbon-color-input" title="Text Color"
            onChange={(e) => run((ed) => ed.chain().setColor(e.target.value).run())}
            value={editor.getAttributes('textStyle').color || '#d4d4d4'} />
        </div>
        <div className="ribbon-divider" />

        {/* Emoji */}
        <div className="ribbon-group" style={{ position: 'relative' }}>
          <button className="ribbon-btn" title="Insert Emoji" onClick={() => setShowEmojiPicker(!showEmojiPicker)}>{icons.emoji}</button>
          {showEmojiPicker && <EmojiPicker editor={editor} onClose={() => setShowEmojiPicker(false)} />}
        </div>
        <div className="ribbon-divider" />

        {/* Undo/Redo */}
        <div className="ribbon-group">
          <button className="ribbon-btn" title="Undo (Ctrl+Z)" disabled={!state.canUndo} onClick={() => run((e) => e.chain().undo().run())}>{icons.undo}</button>
          <button className="ribbon-btn" title="Redo (Ctrl+Shift+Z)" disabled={!state.canRedo} onClick={() => run((e) => e.chain().redo().run())}>{icons.redo}</button>
        </div>
        <div className="ribbon-divider" />

        {/* Export */}
        <div className="ribbon-group" style={{ position: 'relative' }}>
          <button className="ribbon-btn" title="Export" onClick={() => setShowExportMenu(!showExportMenu)}>
            {icons.exportIcon}
          </button>
          {showExportMenu && editor && <ExportMenu editor={editor} onClose={() => setShowExportMenu(false)} />}
        </div>
        <div className="ribbon-divider" />

        {/* Invisible Characters */}
        <div className="ribbon-group">
          <button
            className={`ribbon-btn ${showInvisible ? 'active' : ''}`}
            title="Toggle Invisible Characters"
            onClick={onToggleInvisible}
          >{icons.invisibleChars}</button>
        </div>
        <div className="ribbon-divider" />

        {/* View Mode */}
        <div className="ribbon-group">
          <button className={`ribbon-btn ${showOutline ? 'active' : ''}`} title="Toggle Outline" onClick={onToggleOutline}>{icons.outline}</button>
          <button className={`ribbon-btn ${viewMode === 'rich' ? 'active' : ''}`} title="Rich Editor" onClick={() => onViewModeChange('rich')}>{icons.viewRich}</button>
          <button className={`ribbon-btn ${viewMode === 'source' ? 'active' : ''}`} title="Source View" onClick={() => onViewModeChange('source')}>{icons.viewSource}</button>
          <button className={`ribbon-btn ${viewMode === 'split' ? 'active' : ''}`} title="Split View" onClick={() => onViewModeChange('split')}>{icons.viewSplit}</button>
        </div>
      </div>
    </div>
  );
}
