import { ReactRenderer } from '@tiptap/react';
import tippy, { type Instance as TippyInstance } from 'tippy.js';
import SlashCommandPopup, { type SlashCommandPopupRef } from '../components/SlashCommandPopup';
import type { SuggestionOptions, SuggestionProps, SuggestionKeyDownProps } from '@tiptap/suggestion';

export const slashCommandSuggestion: Partial<SuggestionOptions> = {
  char: '/',
  allowSpaces: false,
  startOfLine: false,

  items: ({ query }: { query: string }) => {
    return [query];
  },

  render: () => {
    let component: ReactRenderer<SlashCommandPopupRef> | null = null;
    let popup: TippyInstance[] | null = null;

    return {
      onStart: (props: SuggestionProps) => {
        component = new ReactRenderer(SlashCommandPopup, {
          props: {
            query: props.query,
            command: (action: (editor: any) => void) => {
              props.editor.chain().focus().deleteRange(props.range).run();
              action(props.editor);
            },
          },
          editor: props.editor,
        });

        if (!props.clientRect) return;

        popup = tippy('body', {
          getReferenceClientRect: props.clientRect as () => DOMRect,
          appendTo: () => document.body,
          content: component.element,
          showOnCreate: true,
          interactive: true,
          trigger: 'manual',
          placement: 'bottom-start',
          theme: 'slash-commands',
          maxWidth: 320,
        });
      },

      onUpdate: (props: SuggestionProps) => {
        component?.updateProps({
          query: props.query,
          command: (action: (editor: any) => void) => {
            props.editor.chain().focus().deleteRange(props.range).run();
            action(props.editor);
          },
        });

        if (props.clientRect) {
          popup?.[0]?.setProps({
            getReferenceClientRect: props.clientRect as () => DOMRect,
          });
        }
      },

      onKeyDown: (props: SuggestionKeyDownProps) => {
        if (props.event.key === 'Escape') {
          popup?.[0]?.hide();
          return true;
        }
        return component?.ref?.onKeyDown(props.event) ?? false;
      },

      onExit: () => {
        popup?.[0]?.destroy();
        component?.destroy();
      },
    };
  },
};
