const esbuild = require('esbuild');
const fs = require('fs');
const path = require('path');

const isWatch = process.argv.includes('--watch');
const isProduction = process.argv.includes('--production');

/** @type {import('esbuild').BuildOptions} */
const buildOptions = {
  entryPoints: ['src/extension.ts'],
  bundle: true,
  outfile: 'dist/extension.js',
  external: ['vscode'],
  format: 'cjs',
  platform: 'node',
  target: 'node18',
  sourcemap: true,
  minify: isProduction,
};

function copyMermaid() {
  const mermaidSrc = path.join(__dirname, 'node_modules/mermaid/dist/mermaid.min.js');
  const mermaidDst = path.join(__dirname, 'dist/webview/assets/mermaid.min.js');
  if (fs.existsSync(mermaidSrc)) {
    fs.mkdirSync(path.dirname(mermaidDst), { recursive: true });
    fs.copyFileSync(mermaidSrc, mermaidDst);
    console.log('esbuild: copied mermaid.min.js to dist/webview/assets/');
  } else {
    console.warn('esbuild: mermaid.min.js not found at', mermaidSrc);
  }
}

async function main() {
  if (isWatch) {
    const ctx = await esbuild.context(buildOptions);
    await ctx.watch();
    console.log('esbuild: watching for changes...');
  } else {
    await esbuild.build(buildOptions);
    console.log('esbuild: extension built successfully');
    copyMermaid();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
