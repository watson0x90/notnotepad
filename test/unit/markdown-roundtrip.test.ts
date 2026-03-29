import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { FrontmatterHandler } from '../../src/FrontmatterHandler';

const fixturesDir = path.join(__dirname, '..', 'fixtures');

describe('Markdown fixtures integrity', () => {
  it('sample.md loads without error', () => {
    const content = fs.readFileSync(path.join(fixturesDir, 'sample.md'), 'utf-8');
    expect(content).toContain('# Main Heading');
    expect(content).toContain('**bold**');
    expect(content).toContain('| Header 1 |');
  });

  it('frontmatter.md round-trips through FrontmatterHandler', () => {
    const content = fs.readFileSync(path.join(fixturesDir, 'frontmatter.md'), 'utf-8');
    const { frontmatter, body } = FrontmatterHandler.extract(content);

    expect(frontmatter).toContain('title: Test Document');
    expect(frontmatter).toContain('tags: [test, sample]');
    expect(body).toContain('# Content After Frontmatter');

    const restored = FrontmatterHandler.restore(frontmatter, body);
    expect(restored).toBe(content);
  });

  it('empty.md has no frontmatter', () => {
    const content = fs.readFileSync(path.join(fixturesDir, 'empty.md'), 'utf-8');
    const { frontmatter, body } = FrontmatterHandler.extract(content);
    expect(frontmatter).toBeNull();
    expect(body).toBe(content);
  });

  it('sample.txt is plain text', () => {
    const content = fs.readFileSync(path.join(fixturesDir, 'sample.txt'), 'utf-8');
    expect(content).toContain('This is a plain text file.');
  });
});
