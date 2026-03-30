import { NodeViewWrapper, NodeViewContent, type NodeViewProps } from '@tiptap/react';
import React, { useCallback, useState, useRef, useEffect } from 'react';

const languages = [
  { value: '', label: 'Plain text' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'python', label: 'Python' },
  { value: 'html', label: 'HTML' },
  { value: 'css', label: 'CSS' },
  { value: 'json', label: 'JSON' },
  { value: 'bash', label: 'Bash' },
  { value: 'shell', label: 'Shell' },
  { value: 'sql', label: 'SQL' },
  { value: 'java', label: 'Java' },
  { value: 'csharp', label: 'C#' },
  { value: 'cpp', label: 'C++' },
  { value: 'go', label: 'Go' },
  { value: 'rust', label: 'Rust' },
  { value: 'ruby', label: 'Ruby' },
  { value: 'php', label: 'PHP' },
  { value: 'swift', label: 'Swift' },
  { value: 'kotlin', label: 'Kotlin' },
  { value: 'yaml', label: 'YAML' },
  { value: 'xml', label: 'XML' },
  { value: 'markdown', label: 'Markdown' },
  { value: 'dockerfile', label: 'Dockerfile' },
  { value: 'graphql', label: 'GraphQL' },
  { value: 'mermaid', label: 'Mermaid Diagram' },
];

// SVG cache keyed by code hash
const svgCache = new Map<string, string>();

function hashCode(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return hash.toString(36);
}

// The HTML for the mermaid renderer iframe
const RENDERER_HTML = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
  body { margin: 0; padding: 8px; background: transparent; overflow: hidden; }
  svg { max-width: 100%; height: auto; }
  .error { color: #f44747; font-size: 12px; }
</style>
</head>
<body>
<div id="output"></div>
<script type="module">
  import mermaid from 'https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs';
  mermaid.initialize({ startOnLoad: false, theme: 'dark', securityLevel: 'loose', fontFamily: 'sans-serif' });
  let n = 0;
  window.addEventListener('message', async (e) => {
    if (e.data.type !== 'render') return;
    try {
      const { svg } = await mermaid.render('m' + (++n), e.data.code);
      document.getElementById('output').innerHTML = svg;
      requestAnimationFrame(() => {
        const h = document.body.scrollHeight;
        e.source.postMessage({ type: 'result', id: e.data.id, svg, height: h }, '*');
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      document.getElementById('output').innerHTML = '<div class="error">' + msg + '</div>';
      requestAnimationFrame(() => {
        const h = document.body.scrollHeight;
        e.source.postMessage({ type: 'error', id: e.data.id, message: msg, height: h }, '*');
      });
    }
  });
  window.parent.postMessage({ type: 'ready' }, '*');
<\/script>
</body>
</html>`;

function MermaidRenderer({ code }: { code: string }) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [svg, setSvg] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [height, setHeight] = useState(200);
  const [loading, setLoading] = useState(true);
  const [iframeReady, setIframeReady] = useState(false);
  const pendingCode = useRef<string | null>(code);
  const requestId = useRef(0);

  // Listen for messages from iframe
  useEffect(() => {
    const handleMessage = (e: MessageEvent) => {
      if (e.data.type === 'ready') {
        setIframeReady(true);
        // Send pending code if we were waiting for the iframe
        if (pendingCode.current && iframeRef.current?.contentWindow) {
          const id = `r${++requestId.current}`;
          iframeRef.current.contentWindow.postMessage(
            { type: 'render', code: pendingCode.current, id }, '*'
          );
          pendingCode.current = null;
        }
      } else if (e.data.type === 'result') {
        setSvg(e.data.svg);
        setError('');
        setHeight(e.data.height || 200);
        setLoading(false);
        // Cache it
        svgCache.set(hashCode(code), e.data.svg);
      } else if (e.data.type === 'error') {
        setError(e.data.message);
        setSvg('');
        setHeight(e.data.height || 60);
        setLoading(false);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [code]);

  // Send code to iframe when ready or when code changes
  useEffect(() => {
    if (iframeReady && iframeRef.current?.contentWindow) {
      const id = `r${++requestId.current}`;
      setLoading(true);
      setError('');
      iframeRef.current.contentWindow.postMessage(
        { type: 'render', code, id }, '*'
      );
    } else {
      pendingCode.current = code;
    }
  }, [code, iframeReady]);

  return (
    <div className="mermaid-renderer" contentEditable={false}>
      {loading && (
        <div className="mermaid-loading">Rendering diagram...</div>
      )}
      {error && (
        <div className="mermaid-error">{error}</div>
      )}
      <iframe
        ref={iframeRef}
        srcDoc={RENDERER_HTML}
        sandbox="allow-scripts"
        style={{
          width: '100%',
          height: `${height}px`,
          border: 'none',
          background: 'var(--vscode-textCodeBlock-background, #1e1e1e)',
          borderRadius: '0 0 4px 4px',
          display: loading ? 'none' : 'block',
        }}
        title="Mermaid Diagram"
      />
    </div>
  );
}

export function CodeBlockNodeView({ node, updateAttributes }: NodeViewProps) {
  const language = node.attrs.language || '';
  const isMermaid = language === 'mermaid';
  const [showDiagram, setShowDiagram] = useState(false);
  const code = node.textContent;
  const cacheKey = hashCode(code);
  const hasCached = svgCache.has(cacheKey);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    updateAttributes({ language: e.target.value });
    if (e.target.value !== 'mermaid') {
      setShowDiagram(false);
    }
  }, [updateAttributes]);

  return (
    <NodeViewWrapper className="code-block-node-view">
      <div className="code-block-header" contentEditable={false}>
        {isMermaid && (
          <button
            className="code-block-toggle"
            onClick={() => setShowDiagram(prev => !prev)}
          >
            {showDiagram ? 'Edit' : (hasCached ? 'Show Diagram' : 'Render Diagram')}
          </button>
        )}
        <select
          className="code-block-language-select"
          value={language}
          onChange={handleChange}
        >
          {languages.map(lang => (
            <option key={lang.value} value={lang.value}>{lang.label}</option>
          ))}
        </select>
      </div>
      {isMermaid && showDiagram ? (
        <>
          <MermaidRenderer code={code} />
          {/* Keep code in DOM but hidden so TipTap can still track it */}
          <div style={{ display: 'none' }}>
            <pre><NodeViewContent as="code" /></pre>
          </div>
        </>
      ) : (
        <pre>
          <NodeViewContent as="code" />
        </pre>
      )}
    </NodeViewWrapper>
  );
}
