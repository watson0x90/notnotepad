export interface FrontmatterResult {
  frontmatter: string | null;
  body: string;
}

export class FrontmatterHandler {
  private static readonly FRONTMATTER_REGEX = /^---\r?\n([\s\S]*?)\r?\n---/;

  static extract(raw: string): FrontmatterResult {
    if (!raw.startsWith('---')) {
      return { frontmatter: null, body: raw };
    }

    const match = raw.match(this.FRONTMATTER_REGEX);
    if (!match) {
      return { frontmatter: null, body: raw };
    }

    const frontmatter = match[0];
    const rest = raw.slice(frontmatter.length);
    // Strip exactly one leading newline so body doesn't double-up on restore
    const body = rest.startsWith('\r\n') ? rest.slice(2) : rest.startsWith('\n') ? rest.slice(1) : rest;
    return { frontmatter, body };
  }

  static restore(frontmatter: string | null, body: string): string {
    if (frontmatter === null) {
      return body;
    }
    // Detect the line ending used in the original frontmatter and preserve it
    const eol = frontmatter.includes('\r\n') ? '\r\n' : '\n';
    // Re-insert the newline that extract stripped (only when body is non-empty)
    return body.length > 0 ? frontmatter + eol + body : frontmatter;
  }
}
