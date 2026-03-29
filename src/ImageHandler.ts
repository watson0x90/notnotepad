import * as path from 'path';

export class ImageHandler {
  static computeRelativePath(documentDir: string, assetAbsolutePath: string): string {
    const rel = path.relative(documentDir, assetAbsolutePath);
    // Ensure forward slashes and ./ prefix
    const normalized = rel.split(path.sep).join('/');
    return normalized.startsWith('.') ? normalized : './' + normalized;
  }

  static generateAssetFilename(originalName: string): string {
    const timestamp = Date.now();
    const ext = path.extname(originalName);
    const base = path.basename(originalName, ext);
    // Sanitize: replace non-alphanumeric (except hyphens) with hyphens, collapse multiples
    const sanitized = base
      .replace(/[^a-zA-Z0-9-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
    return `${timestamp}-${sanitized}${ext}`;
  }

  static getAssetsDir(documentPath: string): string {
    return path.join(path.dirname(documentPath), 'assets').split(path.sep).join('/');
  }

  static getAltText(filename: string): string {
    const ext = path.extname(filename);
    return path.basename(filename, ext);
  }
}
