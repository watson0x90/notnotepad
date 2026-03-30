import * as vscode from 'vscode';
import { NotNotepadProvider } from './NotNotepadProvider';

export function activate(context: vscode.ExtensionContext) {
  const provider = NotNotepadProvider.register(context);
  context.subscriptions.push(provider);

  // Open with default editor command
  context.subscriptions.push(
    vscode.commands.registerCommand('notnotepad.openDefault', () => {
      const activeUri = vscode.window.activeTextEditor?.document.uri;
      if (activeUri) {
        vscode.commands.executeCommand('vscode.openWith', activeUri, 'default');
      }
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('notnotepad.exportHtml', () => {
      NotNotepadProvider.postToActiveWebview({ type: 'requestExport', format: 'html' });
    })
  );

  // Keyboard shortcut forwarding — VS Code intercepts shortcuts before
  // they reach the webview, so we register commands that forward them.
  const keyboardCommands = [
    'selectAll', 'copy', 'cut', 'paste',
    'undo', 'redo',
    'bold', 'italic', 'underline', 'code', 'strike',
    'tab', 'shiftTab',
    'find', 'replace', 'findNext', 'findPrev',
    'zoomIn', 'zoomOut', 'zoomReset',
  ];

  for (const cmd of keyboardCommands) {
    context.subscriptions.push(
      vscode.commands.registerCommand(`notnotepad.keyboard.${cmd}`, () => {
        NotNotepadProvider.postToActiveWebview({ type: 'keyboard', command: cmd });
      })
    );
  }
}

export function deactivate() {}
