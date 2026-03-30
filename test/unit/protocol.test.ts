import { describe, it, expect } from 'vitest';
import {
  isExtensionMessage,
  isWebviewMessage,
  type ExtensionMessage,
  type WebviewMessage,
} from '../../src/shared/protocol';

describe('ExtensionMessage type guards', () => {
  it('accepts valid init message', () => {
    const msg: ExtensionMessage = { type: 'init', content: '# Hello', fileType: 'md', baseUri: 'vscode-webview-resource://test' };
    expect(isExtensionMessage(msg)).toBe(true);
  });

  it('accepts valid update message', () => {
    const msg: ExtensionMessage = { type: 'update', content: 'new content' };
    expect(isExtensionMessage(msg)).toBe(true);
  });

  it('accepts valid theme message', () => {
    const msg: ExtensionMessage = { type: 'theme', theme: 'dark' };
    expect(isExtensionMessage(msg)).toBe(true);
  });

  it('accepts valid imageInserted message', () => {
    const msg: ExtensionMessage = { type: 'imageInserted', src: './assets/img.png', alt: 'img' };
    expect(isExtensionMessage(msg)).toBe(true);
  });

  it('accepts valid fileList message', () => {
    const msg = { type: 'fileList', files: [{ name: 'img.png', isDirectory: false, isImage: true }], directory: '.' };
    expect(isExtensionMessage(msg)).toBe(true);
  });

  it('rejects malformed message', () => {
    expect(isExtensionMessage({ type: 'init' })).toBe(false);
    expect(isExtensionMessage({ type: 'unknown' })).toBe(false);
    expect(isExtensionMessage(null)).toBe(false);
    expect(isExtensionMessage('string')).toBe(false);
  });
});

describe('WebviewMessage type guards', () => {
  it('accepts valid ready message', () => {
    const msg: WebviewMessage = { type: 'ready' };
    expect(isWebviewMessage(msg)).toBe(true);
  });

  it('accepts valid edit message', () => {
    const msg: WebviewMessage = { type: 'edit', content: '# Updated' };
    expect(isWebviewMessage(msg)).toBe(true);
  });

  it('accepts valid insertImage message', () => {
    const msg: WebviewMessage = { type: 'insertImage', mode: 'file' };
    expect(isWebviewMessage(msg)).toBe(true);
  });

  it('accepts valid browseFiles message', () => {
    expect(isWebviewMessage({ type: 'browseFiles', directory: '.' })).toBe(true);
  });

  it('accepts valid resolveImagePath message', () => {
    expect(isWebviewMessage({ type: 'resolveImagePath', relativePath: '@/assets/img.png' })).toBe(true);
  });

  it('rejects malformed message', () => {
    expect(isWebviewMessage({ type: 'edit' })).toBe(false);
    expect(isWebviewMessage({ type: 'insertImage', mode: 'invalid' })).toBe(false);
    expect(isWebviewMessage(null)).toBe(false);
  });
});
