import { describe, it, expect } from 'vitest';
import { ImageHandler } from '../../src/ImageHandler';

describe('ImageHandler.computeRelativePath', () => {
  it('computes relative path from document to asset in same directory', () => {
    const docDir = '/workspace/docs';
    const assetPath = '/workspace/docs/assets/1711700000-photo.png';
    expect(ImageHandler.computeRelativePath(docDir, assetPath)).toBe('./assets/1711700000-photo.png');
  });

  it('computes relative path from nested document', () => {
    const docDir = '/workspace/docs/guides';
    const assetPath = '/workspace/docs/guides/assets/img.png';
    expect(ImageHandler.computeRelativePath(docDir, assetPath)).toBe('./assets/img.png');
  });
});

describe('ImageHandler.generateAssetFilename', () => {
  it('generates timestamped filename', () => {
    const result = ImageHandler.generateAssetFilename('photo.png');
    expect(result).toMatch(/^\d+-photo\.png$/);
  });

  it('sanitizes special characters in filename', () => {
    const result = ImageHandler.generateAssetFilename('my photo (1).png');
    expect(result).toMatch(/^\d+-my-photo-1\.png$/);
  });

  it('preserves file extension', () => {
    const result = ImageHandler.generateAssetFilename('image.jpg');
    expect(result).toMatch(/\.jpg$/);
  });

  it('handles uppercase extensions', () => {
    const result = ImageHandler.generateAssetFilename('PHOTO.PNG');
    expect(result).toMatch(/\.PNG$/);
  });
});

describe('ImageHandler.getAssetsDir', () => {
  it('returns assets dir sibling to document', () => {
    const docUri = '/workspace/docs/readme.md';
    expect(ImageHandler.getAssetsDir(docUri)).toBe('/workspace/docs/assets');
  });
});

describe('ImageHandler.getAltText', () => {
  it('extracts name without extension', () => {
    expect(ImageHandler.getAltText('photo.png')).toBe('photo');
  });

  it('handles multi-dot filenames', () => {
    expect(ImageHandler.getAltText('my.cool.photo.jpg')).toBe('my.cool.photo');
  });
});
