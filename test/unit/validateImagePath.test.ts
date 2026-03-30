import { describe, it, expect } from 'vitest';
import { validateImagePath } from '../../webview/lib/validateImagePath';

describe('validateImagePath', () => {
  // Allowed paths
  it('accepts http URL', () => {
    const r = validateImagePath('https://example.com/img.png');
    expect(r.valid).toBe(true);
    expect(r.type).toBe('url');
  });

  it('accepts http (non-SSL) URL', () => {
    const r = validateImagePath('http://example.com/img.png');
    expect(r.valid).toBe(true);
    expect(r.type).toBe('url');
  });

  it('accepts relative path', () => {
    const r = validateImagePath('./assets/img.png');
    expect(r.valid).toBe(true);
    expect(r.type).toBe('relative');
  });

  it('accepts parent relative path', () => {
    const r = validateImagePath('../img.png');
    expect(r.valid).toBe(true);
    expect(r.type).toBe('relative');
  });

  it('accepts bare filename as relative', () => {
    const r = validateImagePath('image.png');
    expect(r.valid).toBe(true);
    expect(r.type).toBe('relative');
  });

  it('accepts absolute Windows path', () => {
    const r = validateImagePath('C:\\Users\\docs\\img.png');
    expect(r.valid).toBe(true);
    expect(r.type).toBe('absolute');
  });

  it('accepts absolute Unix path', () => {
    const r = validateImagePath('/home/user/img.png');
    expect(r.valid).toBe(true);
    expect(r.type).toBe('absolute');
  });

  it('accepts @/ shorthand', () => {
    const r = validateImagePath('@/assets/img.png');
    expect(r.valid).toBe(true);
    expect(r.type).toBe('at-shorthand');
  });

  it('accepts @ alone', () => {
    const r = validateImagePath('@');
    expect(r.valid).toBe(true);
    expect(r.type).toBe('at-shorthand');
  });

  // Blocked paths
  it('blocks UNC paths', () => {
    const r = validateImagePath('\\\\server\\share\\img.png');
    expect(r.valid).toBe(false);
    expect(r.type).toBe('blocked');
    expect(r.warning).toContain('Network');
  });

  it('blocks //server paths', () => {
    const r = validateImagePath('//server/share/img.png');
    expect(r.valid).toBe(false);
    expect(r.type).toBe('blocked');
  });

  it('blocks javascript:', () => {
    const r = validateImagePath('javascript:alert(1)');
    expect(r.valid).toBe(false);
    expect(r.type).toBe('blocked');
  });

  it('blocks data:', () => {
    const r = validateImagePath('data:image/png;base64,abc');
    expect(r.valid).toBe(false);
    expect(r.type).toBe('blocked');
  });

  it('blocks ftp:', () => {
    const r = validateImagePath('ftp://server/img.png');
    expect(r.valid).toBe(false);
    expect(r.type).toBe('blocked');
  });

  it('blocks smb:', () => {
    const r = validateImagePath('smb://server/share/img.png');
    expect(r.valid).toBe(false);
    expect(r.type).toBe('blocked');
  });

  it('blocks webdav:', () => {
    const r = validateImagePath('webdav://server/img.png');
    expect(r.valid).toBe(false);
    expect(r.type).toBe('blocked');
  });

  it('blocks file://', () => {
    const r = validateImagePath('file:///C:/img.png');
    expect(r.valid).toBe(false);
    expect(r.type).toBe('blocked');
    expect(r.warning).toContain('file://');
  });

  it('blocks empty input', () => {
    const r = validateImagePath('');
    expect(r.valid).toBe(false);
  });
});
