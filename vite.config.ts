import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import fs from 'fs';

// Custom plugin to copy static files after build
function copyStaticFiles(): Plugin {
  return {
    name: 'copy-static-files',
    closeBundle() {
      // Copy mermaid.min.js to the output assets folder
      const src = path.resolve(__dirname, 'node_modules/mermaid/dist/mermaid.min.js');
      const dst = path.resolve(__dirname, 'dist/webview/assets/mermaid.min.js');
      if (fs.existsSync(src)) {
        fs.copyFileSync(src, dst);
        console.log('vite: copied mermaid.min.js to dist/webview/assets/');
      } else {
        console.warn('vite: mermaid.min.js not found at', src);
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), copyStaticFiles()],
  root: 'webview',
  base: './',
  build: {
    outDir: '../dist/webview',
    emptyOutDir: true,
    rollupOptions: {
      output: {
        entryFileNames: 'assets/[name].js',
        chunkFileNames: 'assets/[name].js',
        assetFileNames: 'assets/[name].[ext]',
      },
    },
  },
  resolve: {
    alias: {
      '@shared': path.resolve(__dirname, 'src/shared'),
    },
  },
});
