import { describe, it, expect } from 'vitest';
import { FrontmatterHandler } from '../../src/FrontmatterHandler';

describe('FrontmatterHandler.extract', () => {
  it('extracts YAML frontmatter and body', () => {
    const raw = `---
title: Hello
date: 2024-01-01
---

# Content here`;
    const result = FrontmatterHandler.extract(raw);
    expect(result.frontmatter).toBe(`---
title: Hello
date: 2024-01-01
---`);
    expect(result.body).toBe('\n# Content here');
  });

  it('returns null frontmatter when none present', () => {
    const raw = '# Just a heading\n\nSome text';
    const result = FrontmatterHandler.extract(raw);
    expect(result.frontmatter).toBeNull();
    expect(result.body).toBe('# Just a heading\n\nSome text');
  });

  it('handles empty file', () => {
    const result = FrontmatterHandler.extract('');
    expect(result.frontmatter).toBeNull();
    expect(result.body).toBe('');
  });

  it('ignores --- that is not at position 0', () => {
    const raw = 'Some text\n---\ntitle: not frontmatter\n---\nMore text';
    const result = FrontmatterHandler.extract(raw);
    expect(result.frontmatter).toBeNull();
    expect(result.body).toBe(raw);
  });

  it('ignores --- inside code blocks', () => {
    const raw = `---
title: Real
---

\`\`\`yaml
---
fake: frontmatter
---
\`\`\``;
    const result = FrontmatterHandler.extract(raw);
    expect(result.frontmatter).toBe(`---
title: Real
---`);
    expect(result.body).toContain('```yaml');
  });

  it('handles frontmatter with empty body', () => {
    const raw = `---
title: Only Meta
---`;
    const result = FrontmatterHandler.extract(raw);
    expect(result.frontmatter).toBe(`---
title: Only Meta
---`);
    expect(result.body).toBe('');
  });
});

describe('FrontmatterHandler.restore', () => {
  it('re-attaches frontmatter to body', () => {
    const frontmatter = `---
title: Hello
---`;
    const body = '\n# Content';
    const result = FrontmatterHandler.restore(frontmatter, body);
    expect(result).toBe(`---
title: Hello
---

# Content`);
  });

  it('returns body as-is when frontmatter is null', () => {
    const result = FrontmatterHandler.restore(null, '# Just content');
    expect(result).toBe('# Just content');
  });

  it('round-trips without data loss', () => {
    const original = `---
title: Test
tags: [a, b, c]
---

# Hello World

Some paragraph text.`;
    const { frontmatter, body } = FrontmatterHandler.extract(original);
    const restored = FrontmatterHandler.restore(frontmatter, body);
    expect(restored).toBe(original);
  });
});
