import { NodeViewWrapper, type NodeViewProps } from '@tiptap/react';
import React from 'react';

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

export function ImageNodeView({ node, updateAttributes }: NodeViewProps) {
  const src = node.attrs.src || '';
  const alt = node.attrs.alt || '';
  const title = node.attrs.title || '';
  const resolvedSrc = resolveImageSrc(src, _baseUri);

  return (
    <NodeViewWrapper className="image-node-view">
      <img
        src={resolvedSrc}
        alt={alt}
        title={title}
        style={{ maxWidth: '100%', height: 'auto', borderRadius: '4px' }}
        draggable
      />
    </NodeViewWrapper>
  );
}
