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

// SVG cache
const svgCache = new Map<string, string>();
let renderCounter = 0;

function getMermaid(): any {
  return (window as any).mermaid;
}

function MermaidPreview({ code }: { code: string }) {
  const [svg, setSvg] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    if (!code.trim()) {
      setSvg('');
      setError('');
      setLoading(false);
      return;
    }

    // Check cache first
    const cached = svgCache.get(code);
    if (cached) {
      setSvg(cached);
      setError('');
      setLoading(false);
      return;
    }

    setLoading(true);
    if (debounceRef.current) clearTimeout(debounceRef.current);

    debounceRef.current = setTimeout(async () => {
      const mermaidApi = getMermaid();
      if (!mermaidApi) {
        setError('Mermaid library not loaded');
        setLoading(false);
        return;
      }

      try {
        // Initialize if not already done
        if (!(window as any).__mermaidInitialized) {
          mermaidApi.initialize({
            startOnLoad: false,
            theme: 'dark',
            securityLevel: 'loose',
            fontFamily: 'sans-serif',
          });
          (window as any).__mermaidInitialized = true;
        }

        const id = `mermaid-${++renderCounter}`;
        const { svg: result } = await mermaidApi.render(id, code);
        svgCache.set(code, result);
        setSvg(result);
        setError('');
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        setError(msg);
        setSvg('');
        // Clean up any leftover DOM element mermaid may have inserted
        const el = document.getElementById(`mermaid-${renderCounter}`);
        if (el) el.remove();
      }
      setLoading(false);
    }, 300);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [code]);

  if (loading) {
    return <div className="mermaid-loading" contentEditable={false}>Rendering diagram...</div>;
  }

  if (error) {
    return <div className="mermaid-error" contentEditable={false}>&#9888; {error}</div>;
  }

  if (!svg) return null;

  return (
    <div
      className="mermaid-preview"
      contentEditable={false}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

export function CodeBlockNodeView({ node, updateAttributes }: NodeViewProps) {
  const language = node.attrs.language || '';
  const isMermaid = language === 'mermaid';
  const [showDiagram, setShowDiagram] = useState(isMermaid);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    updateAttributes({ language: e.target.value });
    if (e.target.value !== 'mermaid') setShowDiagram(false);
  }, [updateAttributes]);

  return (
    <NodeViewWrapper className="code-block-node-view">
      <div className="code-block-header" contentEditable={false}>
        {isMermaid && (
          <button
            className="code-block-toggle"
            onClick={() => setShowDiagram(prev => !prev)}
          >
            {showDiagram ? 'Edit' : 'Render Diagram'}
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
          <MermaidPreview code={node.textContent} />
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
