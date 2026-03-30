import { Extension } from '@tiptap/core';
import Suggestion from '@tiptap/suggestion';
import type { SuggestionOptions } from '@tiptap/suggestion';
import { PluginKey } from '@tiptap/pm/state';

export interface FileBrowserOptions {
  suggestion: Partial<SuggestionOptions>;
}

export const FileBrowserExtension = Extension.create<FileBrowserOptions>({
  name: 'fileBrowser',

  addOptions() {
    return {
      suggestion: {
        char: '@',
        allowSpaces: false,
        startOfLine: false,
      },
    };
  },

  addProseMirrorPlugins() {
    return [
      Suggestion({
        editor: this.editor,
        pluginKey: new PluginKey('fileBrowserSuggestion'),
        ...this.options.suggestion,
      }),
    ];
  },
});
