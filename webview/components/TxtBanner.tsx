import React from 'react';

function TxtBanner() {
  return (
    <div className="txt-banner" style={{
      padding: '6px 16px',
      background: 'var(--vscode-editorInfo-background, #063b4920)',
      color: 'var(--vscode-editorInfo-foreground, var(--vscode-foreground))',
      fontSize: '12px',
      borderBottom: '1px solid var(--vscode-editorGroup-border)',
      display: 'flex',
      alignItems: 'center',
      gap: '6px',
    }}>
      <span>ℹ</span>
      <span>Plain text mode — formatting is visual only and will not be saved to the file.</span>
    </div>
  );
}

export default React.memo(TxtBanner);
