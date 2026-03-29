import * as assert from 'assert';
import * as vscode from 'vscode';

suite('Theme Integration', () => {
  test('Can read current color theme kind', () => {
    const theme = vscode.window.activeColorTheme;
    assert.ok(
      [
        vscode.ColorThemeKind.Light,
        vscode.ColorThemeKind.Dark,
        vscode.ColorThemeKind.HighContrast,
        vscode.ColorThemeKind.HighContrastLight,
      ].includes(theme.kind),
      'Theme kind should be a valid value'
    );
  });
});
