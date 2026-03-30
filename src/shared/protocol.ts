// Extension Host → Webview
export type ExtensionMessage =
  | { type: 'init'; content: string; fileType: 'md' | 'txt'; baseUri: string }
  | { type: 'update'; content: string }
  | { type: 'theme'; theme: 'light' | 'dark' | 'high-contrast' }
  | { type: 'imageInserted'; src: string; alt: string }
  | { type: 'fileList'; files: Array<{ name: string; isDirectory: boolean; isImage: boolean }>; directory: string }
  | { type: 'keyboard'; command: string }
  | { type: 'settings'; settings: Record<string, unknown> }
  | { type: 'requestExport'; format: 'html' };

// Webview → Extension Host
export type WebviewMessage =
  | { type: 'ready' }
  | { type: 'edit'; content: string }
  | { type: 'insertImage'; mode: 'url' | 'file' }
  | { type: 'browseFiles'; directory: string }
  | { type: 'resolveImagePath'; relativePath: string }
  | { type: 'dropImage'; fileName: string; data: string }
  | { type: 'exportHtml'; html: string };

export function isExtensionMessage(msg: unknown): msg is ExtensionMessage {
  if (typeof msg !== 'object' || msg === null || !('type' in msg)) {
    return false;
  }
  const m = msg as Record<string, unknown>;
  switch (m.type) {
    case 'init':
      return typeof m.content === 'string' && (m.fileType === 'md' || m.fileType === 'txt') && typeof m.baseUri === 'string';
    case 'update':
      return typeof m.content === 'string';
    case 'theme':
      return m.theme === 'light' || m.theme === 'dark' || m.theme === 'high-contrast';
    case 'imageInserted':
      return typeof m.src === 'string' && typeof m.alt === 'string';
    case 'fileList':
      return Array.isArray(m.files) && typeof m.directory === 'string';
    case 'keyboard':
      return typeof m.command === 'string';
    case 'settings':
      return typeof m.settings === 'object' && m.settings !== null;
    case 'requestExport':
      return m.format === 'html';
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
    case 'browseFiles':
      return typeof m.directory === 'string';
    case 'resolveImagePath':
      return typeof m.relativePath === 'string';
    case 'dropImage':
      return typeof m.fileName === 'string' && typeof m.data === 'string';
    case 'exportHtml':
      return typeof m.html === 'string';
    default:
      return false;
  }
}
