// Extension Host → Webview
export type ExtensionMessage =
  | { type: 'init'; content: string; fileType: 'md' | 'txt' }
  | { type: 'update'; content: string }
  | { type: 'theme'; theme: 'light' | 'dark' | 'high-contrast' }
  | { type: 'imageInserted'; src: string; alt: string };

// Webview → Extension Host
export type WebviewMessage =
  | { type: 'ready' }
  | { type: 'edit'; content: string }
  | { type: 'insertImage'; mode: 'url' | 'file' };

export function isExtensionMessage(msg: unknown): msg is ExtensionMessage {
  if (typeof msg !== 'object' || msg === null || !('type' in msg)) {
    return false;
  }
  const m = msg as Record<string, unknown>;
  switch (m.type) {
    case 'init':
      return typeof m.content === 'string' && (m.fileType === 'md' || m.fileType === 'txt');
    case 'update':
      return typeof m.content === 'string';
    case 'theme':
      return m.theme === 'light' || m.theme === 'dark' || m.theme === 'high-contrast';
    case 'imageInserted':
      return typeof m.src === 'string' && typeof m.alt === 'string';
    default:
      return false;
  }
}

export function isWebviewMessage(msg: unknown): msg is WebviewMessage {
  if (typeof msg !== 'object' || msg === null || !('type' in msg)) {
    return false;
  }
  const m = msg as Record<string, unknown>;
  switch (m.type) {
    case 'ready':
      return true;
    case 'edit':
      return typeof m.content === 'string';
    case 'insertImage':
      return m.mode === 'url' || m.mode === 'file';
    default:
      return false;
  }
}
