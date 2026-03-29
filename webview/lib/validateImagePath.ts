export interface ValidationResult {
  valid: boolean;
  type: 'url' | 'relative' | 'absolute' | 'at-shorthand' | 'blocked';
  warning?: string;
}

const BLOCKED_PROTOCOLS = ['javascript:', 'data:', 'vbscript:', 'ftp:', 'smb:', 'webdav:', 'dav:'];

export function validateImagePath(input: string): ValidationResult {
  const trimmed = input.trim();

  if (!trimmed) {
    return { valid: false, type: 'blocked', warning: 'Please enter a path or URL' };
  }

  // @ shorthand — relative to document directory
  if (trimmed.startsWith('@/') || trimmed === '@') {
    return { valid: true, type: 'at-shorthand' };
  }

  // UNC paths — blocked
  if (trimmed.startsWith('\\\\') || trimmed.startsWith('//')) {
    return { valid: false, type: 'blocked', warning: 'Network/UNC paths (\\\\server\\share) are not supported. Use a local path or URL instead.' };
  }

  // Check for blocked protocols
  const lowerTrimmed = trimmed.toLowerCase();
  for (const protocol of BLOCKED_PROTOCOLS) {
    if (lowerTrimmed.startsWith(protocol)) {
      return { valid: false, type: 'blocked', warning: `${protocol} paths are not supported. Use http://, https://, or a local file path.` };
    }
  }

  // HTTP/HTTPS URLs
  if (lowerTrimmed.startsWith('http://') || lowerTrimmed.startsWith('https://')) {
    try {
      new URL(trimmed);
      return { valid: true, type: 'url' };
    } catch {
      return { valid: false, type: 'blocked', warning: 'Invalid URL format' };
    }
  }

  // file:// protocol — blocked (use local paths instead)
  if (lowerTrimmed.startsWith('file://')) {
    return { valid: false, type: 'blocked', warning: 'file:// URLs are not supported. Use a relative path (./image.png) or the @ shorthand (@/assets/image.png) instead.' };
  }

  // Absolute paths (C:\..., /...)
  if (/^[A-Za-z]:[\\/]/.test(trimmed) || trimmed.startsWith('/')) {
    return { valid: true, type: 'absolute' };
  }

  // Relative paths (./something, ../something, or just filename)
  if (trimmed.startsWith('./') || trimmed.startsWith('../') || !trimmed.includes('://')) {
    return { valid: true, type: 'relative' };
  }

  return { valid: false, type: 'blocked', warning: 'Unsupported path format' };
}
