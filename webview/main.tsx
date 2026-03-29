import React from 'react';
import { createRoot } from 'react-dom/client';

function App() {
  return <div>NotNotepad loading...</div>;
}

const root = createRoot(document.getElementById('root')!);
root.render(<App />);
