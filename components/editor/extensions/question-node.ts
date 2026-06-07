import { Node } from "@tiptap/core";
import { ReactNodeViewRenderer } from "@tiptap/react";
import { QuestionNodeView } from "../question-node-view";

export const QuestionNode = Node.create({
  name: "question",
  group: "block",
  atom: true,
  draggable: false, // handled by dnd-kit

  addAttributes() {
    return {
      id: { default: "" },
      type: { default: "short_text" },
      label: { default: "Untitled question" },
      required: { default: false },
      options: { default: [] },
      analysis: { default: { extract: [] } },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="question"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["div", { "data-type": "question", ...HTMLAttributes }];
  },

  addNodeView() {
    return ReactNodeViewRenderer(QuestionNodeView);
  },
});
