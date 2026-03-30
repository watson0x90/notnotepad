import { NodeViewWrapper, type NodeViewProps } from '@tiptap/react';
import React, { useState, useRef, useEffect } from 'react';

// Resolve a relative image src to a webview-safe URI
function resolveImageSrc(src: string, baseUri: string): string {
  if (!src) return '';

  // Already absolute URL (http/https) — use as-is
  if (src.startsWith('http://') || src.startsWith('https://')) {
    return src;
  }

  // Already a webview URI — use as-is
  if (src.startsWith('vscode-webview-resource://') || src.startsWith('https://file+')) {
    return src;
  }

  // Relative path — resolve against baseUri
  if (baseUri) {
    // Strip leading ./ if present
    const cleanPath = src.startsWith('./') ? src.slice(2) : src;
    // Ensure baseUri ends with /
    const base = baseUri.endsWith('/') ? baseUri : baseUri + '/';
    return base + cleanPath;
  }

  return src;
}

// Global baseUri — set by the Editor component when it mounts
let _baseUri = '';

export function setImageBaseUri(uri: string) {
  _baseUri = uri;
}

export function ImageNodeView({ node, updateAttributes, selected }: NodeViewProps) {
  const src = node.attrs.src || '';
  const alt = node.attrs.alt || '';
  const title = node.attrs.title || '';
  const width = node.attrs.width;
  const resolvedSrc = resolveImageSrc(src, _baseUri);
  const [isResizing, setIsResizing] = useState(false);
  const [showMenu, setShowMenu] = useState<{ x: number; y: number } | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  // Close context menu on outside click
  useEffect(() => {
    if (!showMenu) return;
    const close = () => setShowMenu(null);
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, [showMenu]);

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setShowMenu({ x: e.clientX, y: e.clientY });
  };

  const handleResizeStart = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
    const startX = e.clientX;
    const startWidth = imgRef.current?.offsetWidth || 300;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const newWidth = Math.max(50, startWidth + (moveEvent.clientX - startX));
      updateAttributes({ width: newWidth });
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  return (
    <NodeViewWrapper className={`image-node-view ${selected ? 'selected' : ''}`}>
      <div className="image-resize-container" style={{ width: width ? `${width}px` : undefined, display: 'inline-block', position: 'relative' }}>
        <img
          ref={imgRef}
          src={resolvedSrc}
          alt={alt}
          title={title}
          style={{ width: '100%', height: 'auto', borderRadius: '4px', display: 'block' }}
          draggable={false}
          onContextMenu={handleContextMenu}
        />
        {selected && (
          <div
            className="image-resize-handle"
            onMouseDown={handleResizeStart}
          />
        )}
      </div>
      {showMenu && (
        <div className="image-context-menu" style={{ position: 'fixed', left: showMenu.x, top: showMenu.y, zIndex: 1000 }}>
          <button onClick={() => { updateAttributes({ width: null }); setShowMenu(null); }}>
            Original Size
          </button>
          <button onClick={() => {
            const naturalWidth = imgRef.current?.naturalWidth || 800;
            updateAttributes({ width: Math.round(naturalWidth * 0.25) });
            setShowMenu(null);
          }}>25%</button>
          <button onClick={() => {
            const naturalWidth = imgRef.current?.naturalWidth || 800;
            updateAttributes({ width: Math.round(naturalWidth * 0.5) });
            setShowMenu(null);
          }}>50%</button>
          <button onClick={() => {
            const naturalWidth = imgRef.current?.naturalWidth || 800;
            updateAttributes({ width: Math.round(naturalWidth * 0.75) });
            setShowMenu(null);
          }}>75%</button>
          <button onClick={() => {
            const naturalWidth = imgRef.current?.naturalWidth || 800;
            updateAttributes({ width: naturalWidth });
            setShowMenu(null);
          }}>100%</button>
        </div>
      )}
    </NodeViewWrapper>
  );
}
