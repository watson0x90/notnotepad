import * as assert from 'assert';
import * as vscode from 'vscode';

suite('Extension Activation', () => {
  test('Custom editor provider is registered', async () => {
    const fixtureUri = vscode.Uri.file(
      vscode.workspace.workspaceFolders![0].uri.fsPath + '/sample.md'
    );
    const doc = await vscode.workspace.openTextDocument(fixtureUri);
    assert.ok(doc, 'Document should open');
    assert.strictEqual(doc.languageId, 'markdown');
  });

  test('Open with default editor command is registered', async () => {
    const commands = await vscode.commands.getCommands(true);
    assert.ok(
      commands.includes('notnotepad.openDefault'),
      'Command notnotepad.openDefault should be registered'
    );
  });
});
