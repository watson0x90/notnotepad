import { NodeViewWrapper, NodeViewContent, type NodeViewProps } from '@tiptap/react';
import React, { useCallback, useState, useEffect, useRef } from 'react';

// Common languages for the picker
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

export function CodeBlockNodeView({ node, updateAttributes }: NodeViewProps) {
  const language = node.attrs.language || '';
  const [mermaidSvg, setMermaidSvg] = useState<string>('');
  const [mermaidError, setMermaidError] = useState<string>('');
  const [showSource, setShowSource] = useState(false);
  const mermaidId = useRef(`mermaid-${Math.random().toString(36).slice(2)}`);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    updateAttributes({ language: e.target.value });
  }, [updateAttributes]);

  // Render mermaid diagrams
  useEffect(() => {
    if (language !== 'mermaid') {
      setMermaidSvg('');
      setMermaidError('');
      return;
    }

    const code = node.textContent;
    if (!code.trim()) {
      setMermaidSvg('');
      setMermaidError('');
      return;
    }

    // Dynamic import to avoid loading mermaid when not needed
    import('mermaid').then(async (mermaidModule) => {
      const mermaid = mermaidModule.default;
      mermaid.initialize({
        startOnLoad: false,
        theme: 'dark',
        securityLevel: 'strict',
      });

      try {
        const { svg } = await mermaid.render(mermaidId.current, code);
        setMermaidSvg(svg);
        setMermaidError('');
      } catch (err) {
        setMermaidError(err instanceof Error ? err.message : 'Invalid mermaid syntax');
        setMermaidSvg('');
      }
    });
  }, [language, node.textContent]);

  const isMermaid = language === 'mermaid';

  return (
    <NodeViewWrapper className="code-block-node-view">
      <div className="code-block-header">
        {isMermaid && mermaidSvg && (
          <button
            className="code-block-toggle"
            onClick={() => setShowSource(!showSource)}
            contentEditable={false}
          >
            {showSource ? 'Preview' : 'Source'}
          </button>
        )}
        <select
          className="code-block-language-select"
          value={language}
          onChange={handleChange}
          contentEditable={false}
        >
          {languages.map(lang => (
            <option key={lang.value} value={lang.value}>{lang.label}</option>
          ))}
        </select>
      </div>
      {isMermaid && mermaidSvg && !showSource ? (
        <div
          className="mermaid-preview"
          dangerouslySetInnerHTML={{ __html: mermaidSvg }}
          contentEditable={false}
        />
      ) : isMermaid && mermaidError ? (
        <>
          <div className="mermaid-error" contentEditable={false}>
            ⚠ {mermaidError}
          </div>
          <pre>
            <NodeViewContent as="code" />
          </pre>
        </>
      ) : (
        <pre>
          <NodeViewContent as="code" />
        </pre>
      )}
    </NodeViewWrapper>
  );
}
