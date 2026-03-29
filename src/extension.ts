import * as vscode from 'vscode';
import { NotNotepadProvider } from './NotNotepadProvider';

export function activate(context: vscode.ExtensionContext) {
  const providerDisposable = NotNotepadProvider.register(context);
  context.subscriptions.push(providerDisposable);

  const openDefaultDisposable = vscode.commands.registerCommand(
    'notnotepad.openDefault',
    () => {
      const activeUri = vscode.window.activeTextEditor?.document.uri;
      if (activeUri) {
        vscode.commands.executeCommand('vscode.openWith', activeUri, 'default');
      }
    }
  );
  context.subscriptions.push(openDefaultDisposable);
}

export function deactivate() {}
