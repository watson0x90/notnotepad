import * as vscode from 'vscode';
import { FrontmatterHandler } from './FrontmatterHandler';
import { ImageHandler } from './ImageHandler';
import type { ExtensionMessage, WebviewMessage } from './shared/protocol';
import { isWebviewMessage } from './shared/protocol';

export class NotNotepadProvider implements vscode.CustomTextEditorProvider {
  private static readonly viewType = 'notnotepad.editor';
  private static activeWebview: vscode.Webview | undefined;
  private documentSkipCounts = new Map<string, number>();
  private documentPanelCounts = new Map<string, number>();

  constructor(private readonly context: vscode.ExtensionContext) {}

  static postToActiveWebview(message: ExtensionMessage): void {
    if (NotNotepadProvider.activeWebview) {
      NotNotepadProvider.activeWebview.postMessage(message);
    }
  }

  static register(context: vscode.ExtensionContext): vscode.Disposable {
    const provider = new NotNotepadProvider(context);
    return vscode.window.registerCustomEditorProvider(
      NotNotepadProvider.viewType,
      provider,
      {
        webviewOptions: { retainContextWhenHidden: true },
        supportsMultipleEditorsPerDocument: true,
      }
    );
  }

  resolveCustomTextEditor(
    document: vscode.TextDocument,
    webviewPanel: vscode.WebviewPanel,
    _token: vscode.CancellationToken
  ): void {
    const webview = webviewPanel.webview;
    const docDir = vscode.Uri.joinPath(document.uri, '..');
    const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri;

    webview.options = {
      enableScripts: true,
      localResourceRoots: [
        vscode.Uri.joinPath(this.context.extensionUri, 'dist', 'webview'),
        docDir,
        ...(workspaceRoot ? [workspaceRoot] : []),
      ],
    };

    webview.html = this.getHtmlForWebview(webview);

    // Track active webview for keyboard shortcut forwarding
    NotNotepadProvider.activeWebview = webview;
    const viewStateDisposable = webviewPanel.onDidChangeViewState((e) => {
      if (e.webviewPanel.active) {
        NotNotepadProvider.activeWebview = webview;
      }
    });

    const mdExtensions = ['.md', '.mdx', '.markdown', '.mdown', '.mkd'];
    const ext = document.uri.fsPath.toLowerCase().replace(/^.*(\.[^.]+)$/, '$1');
    const fileType = mdExtensions.includes(ext) ? 'md' : 'txt';
    const baseUri = webview.asWebviewUri(docDir).toString();
    const docKey = document.uri.toString();
    if (!this.documentSkipCounts.has(docKey)) {
      this.documentSkipCounts.set(docKey, 0);
    }
    this.documentPanelCounts.set(docKey, (this.documentPanelCounts.get(docKey) || 0) + 1);
    let storedFrontmatter: string | null = null;

    // Extract frontmatter on first load
    if (fileType === 'md') {
      const { frontmatter } = FrontmatterHandler.extract(document.getText());
      storedFrontmatter = frontmatter;
    }

    const sendInit = () => {
      let content = document.getText();
      if (fileType === 'md' && storedFrontmatter !== null) {
        const { body } = FrontmatterHandler.extract(content);
        content = body;
      }
      const msg: ExtensionMessage = { type: 'init', content, fileType, baseUri };
      webview.postMessage(msg);
    };

    const sendSettings = () => {
      const config = vscode.workspace.getConfiguration('notnotepad');
      const settings = {
        defaultViewMode: config.get('defaultViewMode', 'rich'),
        fontSize: config.get('fontSize', 14),
        showInvisibleCharacters: config.get('showInvisibleCharacters', false),
        enableTypography: config.get('enableTypography', true),
        enableSlashCommands: config.get('enableSlashCommands', true),
        enableFileBrowser: config.get('enableFileBrowser', true),
        imageBehavior: config.get('imageBehavior', 'copy'),
      };
      webview.postMessage({ type: 'settings', settings });
    };

    const configDisposable = vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration('notnotepad')) {
        sendSettings();
      }
    });

    // Listen for webview messages
    const messageDisposable = webview.onDidReceiveMessage(async (msg: unknown) => {
      if (!isWebviewMessage(msg)) {
        return;
      }
      const message = msg as WebviewMessage;

      switch (message.type) {
        case 'ready':
          sendInit();
          sendSettings();
          break;

        case 'edit': {
          let newContent = message.content;
          if (fileType === 'md') {
            newContent = FrontmatterHandler.restore(storedFrontmatter, newContent);
          }

          const edit = new vscode.WorkspaceEdit();
          edit.replace(
            document.uri,
            new vscode.Range(
              document.positionAt(0),
              document.positionAt(document.getText().length)
            ),
            newContent
          );
          this.documentSkipCounts.set(docKey, (this.documentSkipCounts.get(docKey) || 0) + 1);
          const success = await vscode.workspace.applyEdit(edit);
          if (!success) {
            this.documentSkipCounts.set(docKey, (this.documentSkipCounts.get(docKey) || 0) - 1);
          }
          break;
        }

        case 'insertImage': {
          if (message.mode === 'file') {
            const uris = await vscode.window.showOpenDialog({
              canSelectMany: false,
              filters: {
                Images: ['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp'],
              },
            });
            if (uris && uris.length > 0) {
              const sourceUri = uris[0];
              const docDir = vscode.Uri.joinPath(document.uri, '..');
              const originalName = sourceUri.fsPath.split(/[/\\]/).pop() || 'image.png';
              const imageBehavior = vscode.workspace.getConfiguration('notnotepad').get('imageBehavior', 'copy');

              if (imageBehavior === 'reference') {
                // Just compute the relative path from doc to the selected file
                const relativePath = ImageHandler.computeRelativePath(docDir.fsPath, sourceUri.fsPath);
                const alt = ImageHandler.getAltText(originalName);
                const response: ExtensionMessage = {
                  type: 'imageInserted',
                  src: relativePath,
                  alt,
                };
                webview.postMessage(response);
              } else {
                // Copy behavior — save to assets/ folder
                const assetsDir = vscode.Uri.joinPath(docDir, 'assets');

                try {
                  await vscode.workspace.fs.createDirectory(assetsDir);
                } catch {
                  // Directory may already exist
                }

                const newFilename = ImageHandler.generateAssetFilename(originalName);
                const destUri = vscode.Uri.joinPath(assetsDir, newFilename);

                try {
                  await vscode.workspace.fs.copy(sourceUri, destUri);
                  const relativePath = ImageHandler.computeRelativePath(
                    docDir.fsPath,
                    destUri.fsPath
                  );
                  const alt = ImageHandler.getAltText(originalName);
                  const response: ExtensionMessage = {
                    type: 'imageInserted',
                    src: relativePath,
                    alt,
                  };
                  webview.postMessage(response);
                } catch (err) {
                  vscode.window.showErrorMessage(
                    `Failed to copy image: ${err instanceof Error ? err.message : 'Unknown error'}`
                  );
                }
              }
            }
          }
          break;
        }

        case 'browseFiles': {
          const docDir = vscode.Uri.joinPath(document.uri, '..');
          const targetDir = message.directory === '.'
            ? docDir
            : vscode.Uri.joinPath(docDir, message.directory);

          try {
            const entries = await vscode.workspace.fs.readDirectory(targetDir);
            const imageExtensions = ['.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp'];
            const files = entries
              .filter(([name, type]) => {
                if (type === vscode.FileType.Directory) return true;
                return imageExtensions.some(ext => name.toLowerCase().endsWith(ext));
              })
              .map(([name, type]) => ({
                name,
                isDirectory: type === vscode.FileType.Directory,
                isImage: imageExtensions.some(ext => name.toLowerCase().endsWith(ext)),
              }))
              .sort((a, b) => {
                // Directories first, then alphabetical
                if (a.isDirectory !== b.isDirectory) return a.isDirectory ? -1 : 1;
                return a.name.localeCompare(b.name);
              });

            webview.postMessage({ type: 'fileList', files, directory: message.directory });
          } catch {
            webview.postMessage({ type: 'fileList', files: [], directory: message.directory });
          }
          break;
        }

        case 'resolveImagePath': {
          // resolveImagePath is for @-prefixed paths
          // The relativePath comes without the @ prefix
          const relativePath = message.relativePath;
          const docDir = vscode.Uri.joinPath(document.uri, '..');
          const sourceUri = vscode.Uri.joinPath(docDir, relativePath);
          const imageBehaviorResolve = vscode.workspace.getConfiguration('notnotepad').get('imageBehavior', 'copy');

          // Check if the file exists
          try {
            await vscode.workspace.fs.stat(sourceUri);

            if (imageBehaviorResolve === 'reference') {
              // Reference in place — just use relative path
              const alt = relativePath.split(/[/\\]/).pop()?.replace(/\.[^.]+$/, '') || 'image';
              webview.postMessage({ type: 'imageInserted', src: './' + relativePath.replace(/\\/g, '/'), alt });
            } else {
              // Copy to assets
              const assetsDir = vscode.Uri.joinPath(docDir, 'assets');
              try {
                await vscode.workspace.fs.createDirectory(assetsDir);
              } catch { /* may already exist */ }

              const fileName = relativePath.split(/[/\\]/).pop() || 'image.png';
              const newFilename = ImageHandler.generateAssetFilename(fileName);
              const destUri = vscode.Uri.joinPath(assetsDir, newFilename);

              await vscode.workspace.fs.copy(sourceUri, destUri);
              const destRelative = ImageHandler.computeRelativePath(docDir.fsPath, destUri.fsPath);
              const alt = ImageHandler.getAltText(fileName);
              webview.postMessage({ type: 'imageInserted', src: destRelative, alt });
            }
          } catch {
            vscode.window.showErrorMessage(`Image not found: ${relativePath}`);
          }
          break;
        }

        case 'dropImage': {
          const { fileName, data } = message as any;
          const docDir = vscode.Uri.joinPath(document.uri, '..');
          const imageBehaviorDrop = vscode.workspace.getConfiguration('notnotepad').get('imageBehavior', 'copy');

          // Dropped images always come as base64 data, so we must write them somewhere.
          // Even in 'reference' mode, we save to assets since there's no original file path.
          const assetsDir = vscode.Uri.joinPath(docDir, 'assets');

          try {
            await vscode.workspace.fs.createDirectory(assetsDir);
          } catch { /* may already exist */ }

          const newFilename = ImageHandler.generateAssetFilename(fileName);
          const destUri = vscode.Uri.joinPath(assetsDir, newFilename);

          try {
            const buffer = Buffer.from(data, 'base64');
            await vscode.workspace.fs.writeFile(destUri, buffer);
            const relativePath = ImageHandler.computeRelativePath(docDir.fsPath, destUri.fsPath);
            const alt = ImageHandler.getAltText(fileName);
            webview.postMessage({ type: 'imageInserted', src: relativePath, alt });
          } catch (err) {
            vscode.window.showErrorMessage(`Failed to save dropped image: ${err instanceof Error ? err.message : 'Unknown error'}`);
          }
          break;
        }

        case 'exportHtml': {
          const html = (message as any).html;
          const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${document.uri.fsPath.split(/[/\\]/).pop()}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 800px; margin: 40px auto; padding: 0 20px; line-height: 1.6; color: #333; }
    pre { background: #f5f5f5; padding: 16px; border-radius: 4px; overflow-x: auto; }
    code { background: #f0f0f0; padding: 2px 6px; border-radius: 3px; font-size: 0.9em; }
    pre code { background: none; padding: 0; }
    blockquote { border-left: 3px solid #ddd; margin: 0; padding: 0.5em 1em; color: #666; }
    table { border-collapse: collapse; width: 100%; }
    th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
    th { background: #f5f5f5; }
    img { max-width: 100%; }
    h1, h2 { border-bottom: 1px solid #eee; padding-bottom: 0.3em; }
  </style>
</head>
<body>
${html}
</body>
</html>`;

          const defaultPath = document.uri.fsPath.replace(/\.[^.]+$/, '.html');
          const saveUri = await vscode.window.showSaveDialog({
            defaultUri: vscode.Uri.file(defaultPath),
            filters: { 'HTML': ['html'] },
          });
          if (saveUri) {
            await vscode.workspace.fs.writeFile(saveUri, Buffer.from(fullHtml, 'utf-8'));
            vscode.window.showInformationMessage(`Exported to ${saveUri.fsPath}`);
          }
          break;
        }
      }
    });

    // Listen for external document changes
    const changeDisposable = vscode.workspace.onDidChangeTextDocument((e) => {
      if (e.document.uri.toString() !== document.uri.toString()) {
        return;
      }
      const currentSkip = this.documentSkipCounts.get(docKey) || 0;
      if (currentSkip > 0) {
        this.documentSkipCounts.set(docKey, currentSkip - 1);
        return;
      }
      let content = document.getText();
      if (fileType === 'md') {
        const extracted = FrontmatterHandler.extract(content);
        storedFrontmatter = extracted.frontmatter;
        content = extracted.body;
      }
      const msg: ExtensionMessage = { type: 'update', content };
      webview.postMessage(msg);
    });

    // Listen for theme changes
    const themeDisposable = vscode.window.onDidChangeActiveColorTheme((theme) => {
      let themeName: 'light' | 'dark' | 'high-contrast';
      switch (theme.kind) {
        case vscode.ColorThemeKind.Light:
        case vscode.ColorThemeKind.HighContrastLight:
          themeName = 'light';
          break;
        case vscode.ColorThemeKind.HighContrast:
          themeName = 'high-contrast';
          break;
        default:
          themeName = 'dark';
      }
      const msg: ExtensionMessage = { type: 'theme', theme: themeName };
      webview.postMessage(msg);
    });

    webviewPanel.onDidDispose(() => {
      messageDisposable.dispose();
      changeDisposable.dispose();
      themeDisposable.dispose();
      viewStateDisposable.dispose();
      configDisposable.dispose();
      if (NotNotepadProvider.activeWebview === webview) {
        NotNotepadProvider.activeWebview = undefined;
      }
      const remaining = (this.documentPanelCounts.get(docKey) || 1) - 1;
      if (remaining <= 0) {
        this.documentPanelCounts.delete(docKey);
        this.documentSkipCounts.delete(docKey);
      } else {
        this.documentPanelCounts.set(docKey, remaining);
      }
    });
  }

  private getHtmlForWebview(webview: vscode.Webview): string {
    const distUri = vscode.Uri.joinPath(this.context.extensionUri, 'dist', 'webview');
    const scriptUri = webview.asWebviewUri(vscode.Uri.joinPath(distUri, 'assets', 'index.js'));
    const styleUri = webview.asWebviewUri(vscode.Uri.joinPath(distUri, 'assets', 'index.css'));
    const mermaidUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this.context.extensionUri, 'dist', 'webview', 'assets', 'mermaid.min.js')
    );

    const nonce = getNonce();

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}'; img-src ${webview.cspSource} https: data:; font-src ${webview.cspSource} data:;" />
  <link rel="stylesheet" href="${styleUri}" />
  <title>NotNotepad</title>
</head>
<body>
  <div id="root"></div>
  <script nonce="${nonce}" src="${mermaidUri}"></script>
  <script nonce="${nonce}" src="${scriptUri}"></script>
</body>
</html>`;
  }
}

function getNonce(): string {
  let text = '';
  const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  for (let i = 0; i < 32; i++) {
    text += possible.charAt(Math.floor(Math.random() * possible.length));
  }
  return text;
}
