import * as assert from 'assert';
import * as vscode from 'vscode';
import * as path from 'path';

suite('Editor Functionality', () => {
  test('Opens .md file without error', async () => {
    const fixtureUri = vscode.Uri.file(
      path.join(vscode.workspace.workspaceFolders![0].uri.fsPath, 'sample.md')
    );
    const doc = await vscode.workspace.openTextDocument(fixtureUri);
    assert.ok(doc.getText().length > 0, 'Document should have content');
  });

  test('Opens .txt file without error', async () => {
    const fixtureUri = vscode.Uri.file(
      path.join(vscode.workspace.workspaceFolders![0].uri.fsPath, 'sample.txt')
    );
    const doc = await vscode.workspace.openTextDocument(fixtureUri);
    assert.ok(doc.getText().includes('plain text'), 'Should contain plain text content');
  });

  test('Opens empty .md file without error', async () => {
    const fixtureUri = vscode.Uri.file(
      path.join(vscode.workspace.workspaceFolders![0].uri.fsPath, 'empty.md')
    );
    const doc = await vscode.workspace.openTextDocument(fixtureUri);
    assert.ok(doc, 'Empty document should open');
  });
});
