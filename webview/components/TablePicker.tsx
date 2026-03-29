import React, { useState, useCallback, useEffect } from 'react';
import type { Editor } from '@tiptap/react';

interface TablePickerProps {
  editor: Editor;
  onClose: () => void;
}

const MAX_ROWS = 8;
const MAX_COLS = 8;

export default function TablePicker({ editor, onClose }: TablePickerProps) {
  const [hoverRow, setHoverRow] = useState(0);
  const [hoverCol, setHoverCol] = useState(0);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest('.table-picker')) onClose();
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [onClose]);

  const insertTable = useCallback((rows: number, cols: number) => {
    editor.chain().focus().insertTable({ rows, cols, withHeaderRow: true }).run();
    onClose();
  }, [editor, onClose]);

  return (
    <div className="table-picker popover">
      <div className="table-picker-label">{hoverRow > 0 ? `${hoverRow} × ${hoverCol}` : 'Select size'}</div>
      <div className="table-picker-grid" role="grid" aria-label="Table size picker">
        {Array.from({ length: MAX_ROWS }, (_, row) =>
          Array.from({ length: MAX_COLS }, (_, col) => (
            <div key={`${row}-${col}`}
              role="button"
              tabIndex={0}
              aria-label={`Insert ${row + 1} by ${col + 1} table`}
              className={`table-picker-cell ${row < hoverRow && col < hoverCol ? 'highlighted' : ''}`}
              onMouseEnter={() => { setHoverRow(row + 1); setHoverCol(col + 1); }}
              onClick={() => insertTable(row + 1, col + 1)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); insertTable(row + 1, col + 1); } }} />
          ))
        )}
      </div>
    </div>
  );
}
