import { Extension } from "@tiptap/core";
import Suggestion from "@tiptap/suggestion";
import { ReactRenderer } from "@tiptap/react";
import type { BlockType } from "@/types/database";
import { SlashCommandList } from "../slash-command-list";

export interface CommandItem {
  title: string;
  description: string;
  type: BlockType;
}

export const BLOCK_COMMANDS: CommandItem[] = [
  {
    title: "Short answer",
    description: "Single line text response",
    type: "short_text",
  },
  {
    title: "Long answer",
    description: "Multi-paragraph text response",
    type: "long_text",
  },
  {
    title: "Multiple choice",
    description: "Select one option",
    type: "single_choice",
  },
  {
    title: "Checkboxes",
    description: "Select multiple options",
    type: "multi_choice",
  },
  {
    title: "Rating",
    description: "1–5 star or number scale",
    type: "rating",
  },
  {
    title: "Number",
    description: "Numeric input",
    type: "number",
  },
  {
    title: "Email",
    description: "Email address",
    type: "email",
  },
  {
    title: "Date",
    description: "Date picker",
    type: "date",
  },
];

export const SlashCommand = Extension.create({
  name: "slashCommand",

  addProseMirrorPlugins() {
    return [
      Suggestion({
        editor: this.editor,
        char: "/",
        allowSpaces: false,
        startOfLine: false,

        items: ({ query }) => {
          const q = query.toLowerCase();
          if (!q) return BLOCK_COMMANDS;
          return BLOCK_COMMANDS.filter(
            (cmd) =>
              cmd.title.toLowerCase().includes(q) ||
              cmd.description.toLowerCase().includes(q) ||
              cmd.type.includes(q)
          );
        },

        command: ({ editor, range, props }) => {
          const item = props as CommandItem;
          const isChoice =
            item.type === "single_choice" || item.type === "multi_choice";

          editor
            .chain()
            .focus()
            .deleteRange(range)
            .insertContent({
              type: "question",
              attrs: {
                id: crypto.randomUUID(),
                type: item.type,
                label: "",
                required: false,
                options: isChoice ? ["Option 1", "Option 2"] : [],
                analysis: { extract: [] },
              },
            })
            .run();
        },

        render: () => {
          let renderer: ReactRenderer | null = null;
          let container: HTMLDivElement | null = null;

          return {
            onStart(props) {
              container = document.createElement("div");
              container.style.cssText =
                "position:fixed;z-index:9999;pointer-events:auto;";
              document.body.appendChild(container);

              renderer = new ReactRenderer(SlashCommandList, {
                props: { ...props, items: props.items as CommandItem[] },
                editor: props.editor,
              });
              container.appendChild(renderer.element);

              const rect = props.clientRect?.();
              if (rect && container) {
                container.style.left = `${rect.left}px`;
                container.style.top = `${rect.bottom + 6}px`;
              }
            },

            onUpdate(props) {
              renderer?.updateProps({
                ...props,
                items: props.items as CommandItem[],
              });
              const rect = props.clientRect?.();
              if (rect && container) {
                container.style.left = `${rect.left}px`;
                container.style.top = `${rect.bottom + 6}px`;
              }
            },

            onKeyDown({ event }) {
              if (event.key === "Escape") {
                renderer?.destroy();
                container?.remove();
                renderer = null;
                container = null;
                return true;
              }
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              return (renderer?.ref as any)?.onKeyDown?.({ event }) ?? false;
            },

            onExit() {
              renderer?.destroy();
              container?.remove();
              renderer = null;
              container = null;
            },
          };
        },
      }),
    ];
  },
});
