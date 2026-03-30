export function textToHtml(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/\t/g, '    ')  // 4 spaces for tabs
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .split('\n')
    .map(line => {
      const escaped = line || '<br>';
      return '<p>' + escaped.replace(/^ +/, m => '&nbsp;'.repeat(m.length)) + '</p>';
    })
    .join('');
}
