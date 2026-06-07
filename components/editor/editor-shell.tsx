"use client";

import { useRef, useState } from "react";
import { Editor } from "./editor";
import { createClient } from "@/lib/supabase/client";

interface EditorShellProps {
  form: {
    id: string;
    title: string;
    schema: unknown;
  };
}

export function EditorShell({ form }: EditorShellProps) {
  const [title, setTitle] = useState(form.title);
  const titleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function handleTitleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const next = e.target.value;
    setTitle(next);
    if (titleTimer.current) clearTimeout(titleTimer.current);
    titleTimer.current = setTimeout(async () => {
      const supabase = createClient();
      await supabase
        .from("forms")
        .update({ title: next })
        .eq("id", form.id);
    }, 800);
  }

  const initialContent = form.schema
    ? buildInitialContent(form.schema as { blocks?: unknown[] })
    : null;

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-2xl px-8 py-12">
        <input
          type="text"
          value={title}
          onChange={handleTitleChange}
          placeholder="Untitled form"
          className="w-full bg-transparent font-display text-4xl font-semibold leading-tight tracking-tight text-foreground placeholder:text-muted-foreground/40 focus:outline-none"
        />
        <div className="mt-3 h-px bg-border" />

        <div className="mt-8 text-base leading-relaxed">
          <Editor
            formId={form.id}
            initialContent={initialContent}
          />
        </div>
      </div>
    </div>
  );
}

function buildInitialContent(schema: { blocks?: unknown[] }) {
  const blocks = schema.blocks ?? [];
  if (!blocks.length) return null;
  return {
    type: "doc",
    content: blocks.map((b) => ({ type: "question", attrs: b })),
  };
}
