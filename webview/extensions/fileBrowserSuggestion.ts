import { ReactRenderer } from '@tiptap/react';
import tippy, { type Instance as TippyInstance } from 'tippy.js';
import FileBrowserPopup, { type FileBrowserPopupRef } from '../components/FileBrowserPopup';
import type { SuggestionOptions, SuggestionProps, SuggestionKeyDownProps } from '@tiptap/suggestion';

export const fileBrowserSuggestion: Partial<SuggestionOptions> = {
  char: '@',
  allowSpaces: false,

  items: ({ query }: { query: string }) => {
    // We don't filter here -- the popup handles its own filtering via messages
    // Return the query so the popup knows what to filter
    return [query];
  },

  render: () => {
    let component: ReactRenderer<FileBrowserPopupRef> | null = null;
    let popup: TippyInstance[] | null = null;

    return {
      onStart: (props: SuggestionProps) => {
        component = new ReactRenderer(FileBrowserPopup, {
          props: {
            query: props.query,
            command: (attrs: { src: string; alt: string }) => {
              // Replace the @query text with an image node
              props.editor
                .chain()
                .focus()
                .deleteRange(props.range)
                .setImage(attrs)
                .run();
            },
            onExit: () => {
              popup?.[0]?.hide();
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
          theme: 'file-browser',
          maxWidth: 350,
        });
      },

      onUpdate: (props: SuggestionProps) => {
        component?.updateProps({
          query: props.query,
          command: (attrs: { src: string; alt: string }) => {
            props.editor
              .chain()
              .focus()
              .deleteRange(props.range)
              .setImage(attrs)
              .run();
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
