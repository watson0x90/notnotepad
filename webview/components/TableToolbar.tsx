import React, { useState, useEffect } from 'react';
import type { Editor } from '@tiptap/react';

interface TableToolbarProps {
  editor: Editor;
}

export default function TableToolbar({ editor }: TableToolbarProps) {
  const [isInTable, setIsInTable] = useState(false);

  useEffect(() => {
    const update = () => setIsInTable(editor.isActive('table'));
    editor.on('selectionUpdate', update);
    update();
    return () => { editor.off('selectionUpdate', update); };
  }, [editor]);

  if (!isInTable) return null;

  return (
    <div className="table-toolbar">
      <button className="table-toolbar-btn" title="Add Column Before" onClick={() => editor.chain().focus().addColumnBefore().run()}>
        &larr; Col
      </button>
      <button className="table-toolbar-btn" title="Add Column After" onClick={() => editor.chain().focus().addColumnAfter().run()}>
        Col &rarr;
      </button>
      <button className="table-toolbar-btn" title="Delete Column" onClick={() => editor.chain().focus().deleteColumn().run()}>
        &#x2715; Col
      </button>
      <div className="table-toolbar-divider" />
      <button className="table-toolbar-btn" title="Add Row Before" onClick={() => editor.chain().focus().addRowBefore().run()}>
        &uarr; Row
      </button>
      <button className="table-toolbar-btn" title="Add Row After" onClick={() => editor.chain().focus().addRowAfter().run()}>
        Row &darr;
      </button>
      <button className="table-toolbar-btn" title="Delete Row" onClick={() => editor.chain().focus().deleteRow().run()}>
        &#x2715; Row
      </button>
      <div className="table-toolbar-divider" />
      <button className="table-toolbar-btn" title="Merge Cells" onClick={() => editor.chain().focus().mergeCells().run()}>
        Merge
      </button>
      <button className="table-toolbar-btn" title="Split Cell" onClick={() => editor.chain().focus().splitCell().run()}>
        Split
      </button>
      <div className="table-toolbar-divider" />
      <button className="table-toolbar-btn table-toolbar-btn-danger" title="Delete Table" onClick={() => editor.chain().focus().deleteTable().run()}>
        &#x2715; Table
      </button>
    </div>
  );
}
