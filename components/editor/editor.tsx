"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { QuestionNode } from "./extensions/question-node";
import { SlashCommand } from "./extensions/slash-command";
import { createClient } from "@/lib/supabase/client";

interface EditorProps {
  formId: string;
  initialContent?: object | null;
}

export function Editor({ formId, initialContent }: EditorProps) {
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: false,
        bulletList: false,
        orderedList: false,
        listItem: false,
        blockquote: false,
        codeBlock: false,
        horizontalRule: false,
      }),
      Placeholder.configure({
        placeholder: "Type '/' to add a question…",
        showOnlyWhenEditable: true,
        showOnlyCurrent: true,
      }),
      QuestionNode,
      SlashCommand,
    ],
    content: initialContent ?? undefined,
    immediatelyRender: true,
    editorProps: {
      attributes: {
        class: "outline-none min-h-[60vh]",
        spellcheck: "true",
      },
    },
    onUpdate: ({ editor }) => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(async () => {
        const json = editor.getJSON();
        const blocks = (json.content ?? [])
          .filter((n) => n.type === "question")
          .map((n) => n.attrs);

        const supabase = createClient();
        await supabase
          .from("forms")
          .update({ schema: { blocks } })
          .eq("id", formId);
      }, 800);
    },
  });

  useEffect(() => {
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, []);

  // Derive sorted block IDs for dnd-kit from editor document
  const blockIds = useMemo(() => {
    if (!editor) return [];
    const json = editor.getJSON();
    return (json.content ?? [])
      .filter((n) => n.type === "question")
      .map((n) => n.attrs?.id as string)
      .filter(Boolean);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor?.state]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = useCallback(
    ({ active, over }: DragEndEvent) => {
      if (!editor || !over || active.id === over.id) return;

      const json = editor.getJSON();
      const content = json.content ?? [];

      const sourceIdx = content.findIndex(
        (n) => n.attrs?.id === active.id
      );
      const overIdx = content.findIndex(
        (n) => n.attrs?.id === over.id
      );
      if (sourceIdx === -1 || overIdx === -1) return;

      const newContent = [...content];
      const [moved] = newContent.splice(sourceIdx, 1);
      newContent.splice(overIdx, 0, moved);

      editor.commands.setContent({ ...json, content: newContent }, { emitUpdate: false });
    },
    [editor]
  );

  if (!editor) return null;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={blockIds} strategy={verticalListSortingStrategy}>
        <EditorContent editor={editor} className="w-full" />
      </SortableContext>
    </DndContext>
  );
}
