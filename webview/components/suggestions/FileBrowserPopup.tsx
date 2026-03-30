import React, { useState, useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import { getVsCodeApi } from '../../lib/vscodeApi';
import type { WebviewMessage } from '@shared/protocol';

const vscode = getVsCodeApi();

interface FileEntry {
  name: string;
  isDirectory: boolean;
  isImage: boolean;
}

export interface FileBrowserPopupRef {
  onKeyDown: (event: KeyboardEvent) => boolean;
}

interface FileBrowserPopupProps {
  query: string;
  command: (attrs: { src: string; alt: string }) => void;
  onExit: () => void;
}

const FileBrowserPopup = forwardRef<FileBrowserPopupRef, FileBrowserPopupProps>(
  ({ query, command, onExit }, ref) => {
    const [files, setFiles] = useState<FileEntry[]>([]);
    const [selectedIndex, setSelectedIndex] = useState(0);
    const [currentDir, setCurrentDir] = useState('.');
    const lastRequestedDir = useRef('.');
    const containerRef = useRef<HTMLDivElement>(null);

    // Parse query to extract directory and filter
    const getQueryParts = (q: string) => {
      const lastSlash = q.lastIndexOf('/');
      if (lastSlash === -1) return { dir: '.', filter: q };
      return {
        dir: q.slice(0, lastSlash) || '.',
        filter: q.slice(lastSlash + 1),
      };
    };

    const { dir, filter } = getQueryParts(query);

    // Request directory listing when directory changes
    useEffect(() => {
      if (dir !== lastRequestedDir.current) {
        lastRequestedDir.current = dir;
        setCurrentDir(dir);
        const msg: WebviewMessage = { type: 'browseFiles', directory: dir };
        vscode.postMessage(msg);
      }
    }, [dir]);

    // Initial load
    useEffect(() => {
      const msg: WebviewMessage = { type: 'browseFiles', directory: '.' };
      vscode.postMessage(msg);
    }, []);

    // Listen for fileList responses
    useEffect(() => {
      const handleMessage = (event: MessageEvent) => {
        if (event.data.type === 'fileList' && event.data.directory === lastRequestedDir.current) {
          setFiles(event.data.files);
          setSelectedIndex(0);
        }
      };
      window.addEventListener('message', handleMessage);
      return () => window.removeEventListener('message', handleMessage);
    }, []);

    // Filter files based on typed text after last /
    const filtered = filter
      ? files.filter(f => f.name.toLowerCase().startsWith(filter.toLowerCase()))
      : files;

    // Reset selection when filter changes
    useEffect(() => {
      setSelectedIndex(0);
    }, [filter]);

    const selectItem = (entry: FileEntry) => {
      if (entry.isDirectory) {
        // Can't navigate directories through the suggestion query directly.
        // Instead, we need the user to type the path. We'll insert the directory
        // name followed by / so they can keep navigating.
        // Unfortunately, Tiptap's suggestion plugin replaces the query text.
        // So we can't really "navigate" -- we should just show what's available.
        // For directories, do nothing (user continues typing the path).
        return;
      }
      // Image file selected -- build the relative path and insert
      const relativePath = dir === '.' ? entry.name : `${dir}/${entry.name}`;
      const alt = entry.name.replace(/\.[^.]+$/, '');
      command({ src: './' + relativePath, alt });
    };

    useImperativeHandle(ref, () => ({
      onKeyDown: (event: KeyboardEvent) => {
        if (event.key === 'ArrowDown') {
          setSelectedIndex(prev => (prev + 1) % Math.max(filtered.length, 1));
          return true;
        }
        if (event.key === 'ArrowUp') {
          setSelectedIndex(prev => (prev - 1 + filtered.length) % Math.max(filtered.length, 1));
          return true;
        }
        if (event.key === 'Enter' || event.key === 'Tab') {
          if (filtered.length > 0 && selectedIndex < filtered.length) {
            selectItem(filtered[selectedIndex]);
          }
          return true;
        }
        if (event.key === 'Escape') {
          onExit();
          return true;
        }
        return false;
      },
    }));

    // Scroll selected item into view
    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;
      const selected = container.children[selectedIndex] as HTMLElement;
      if (selected) {
        selected.scrollIntoView({ block: 'nearest' });
      }
    }, [selectedIndex]);

    if (filtered.length === 0) {
      return (
        <div className="file-browser-popup" ref={containerRef}>
          <div className="file-browser-item" style={{ opacity: 0.5 }}>
            No images found{filter ? ` matching "${filter}"` : ''}
          </div>
        </div>
      );
    }

    return (
      <div className="file-browser-popup" ref={containerRef}>
        {filtered.map((entry, i) => (
          <div
            key={entry.name}
            className={`file-browser-item ${i === selectedIndex ? 'selected' : ''} ${entry.isDirectory ? 'is-directory' : ''}`}
            onClick={() => selectItem(entry)}
            onMouseEnter={() => setSelectedIndex(i)}
          >
            <span className="file-browser-icon">{entry.isDirectory ? '\u{1F4C1}' : '\u{1F5BC}'}</span>
            <span className="file-browser-name">{entry.name}</span>
            {entry.isDirectory && <span className="file-browser-hint">type / to enter</span>}
          </div>
        ))}
      </div>
    );
  }
);

FileBrowserPopup.displayName = 'FileBrowserPopup';
export default FileBrowserPopup;
