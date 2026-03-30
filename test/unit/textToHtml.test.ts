import { describe, it, expect } from 'vitest';
import { textToHtml } from '../../webview/lib/textToHtml';

describe('textToHtml', () => {
  it('wraps plain text in paragraph', () => {
    expect(textToHtml('hello')).toBe('<p>hello</p>');
  });

  it('splits lines into separate paragraphs', () => {
    expect(textToHtml('line1\nline2')).toBe('<p>line1</p><p>line2</p>');
  });

  it('handles Windows line endings', () => {
    expect(textToHtml('line1\r\nline2')).toBe('<p>line1</p><p>line2</p>');
  });

  it('escapes HTML special characters', () => {
    expect(textToHtml('<script>&</script>')).toBe('<p>&lt;script&gt;&amp;&lt;/script&gt;</p>');
  });

  it('handles empty lines with br', () => {
    expect(textToHtml('above\n\nbelow')).toBe('<p>above</p><p><br></p><p>below</p>');
  });

  it('handles empty string', () => {
    expect(textToHtml('')).toBe('<p><br></p>');
  });

  it('preserves leading spaces as nbsp', () => {
    expect(textToHtml('  indented')).toBe('<p>&nbsp;&nbsp;indented</p>');
  });
});
