"use client";

import {
  Type,
  AlignLeft,
  ListOrdered,
  CheckSquare,
  Star,
  Hash,
  Mail,
  Calendar,
  Trash2,
  Plus,
  X,
} from "lucide-react";
import { NodeViewWrapper } from "@tiptap/react";
import type { NodeViewProps } from "@tiptap/react";
import type { BlockType } from "@/types/database";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

const TYPE_LABEL: Record<BlockType, string> = {
  short_text: "Short answer",
  long_text: "Long answer",
  single_choice: "Multiple choice",
  multi_choice: "Checkboxes",
  rating: "Rating",
  number: "Number",
  email: "Email",
  date: "Date",
  file: "File upload",
};

const TYPE_ICON: Record<BlockType, React.ReactNode> = {
  short_text: <Type className="size-3.5" strokeWidth={1.5} />,
  long_text: <AlignLeft className="size-3.5" strokeWidth={1.5} />,
  single_choice: <ListOrdered className="size-3.5" strokeWidth={1.5} />,
  multi_choice: <CheckSquare className="size-3.5" strokeWidth={1.5} />,
  rating: <Star className="size-3.5" strokeWidth={1.5} />,
  number: <Hash className="size-3.5" strokeWidth={1.5} />,
  email: <Mail className="size-3.5" strokeWidth={1.5} />,
  date: <Calendar className="size-3.5" strokeWidth={1.5} />,
  file: <AlignLeft className="size-3.5" strokeWidth={1.5} />,
};

export function QuestionNodeView({ node, updateAttributes, deleteNode }: NodeViewProps) {
  const { id, type, label, required, options } = node.attrs as {
    id: string;
    type: BlockType;
    label: string;
    required: boolean;
    options: string[];
  };

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  const isChoice = type === "single_choice" || type === "multi_choice";

  function updateOption(index: number, value: string) {
    const next = [...options];
    next[index] = value;
    updateAttributes({ options: next });
  }

  function addOption() {
    updateAttributes({ options: [...options, `Option ${options.length + 1}`] });
  }

  function removeOption(index: number) {
    updateAttributes({ options: options.filter((_, i) => i !== index) });
  }

  return (
    <NodeViewWrapper>
      <div
        ref={setNodeRef}
        style={style}
        className="group relative mb-3 rounded-xl border border-border bg-card transition-shadow hover:shadow-sm"
      >
        {/* Drag handle */}
        <button
          {...attributes}
          {...listeners}
          className="absolute -left-6 top-3 flex h-6 w-5 cursor-grab items-center justify-center opacity-0 transition-opacity group-hover:opacity-60 active:cursor-grabbing"
          aria-label="Drag to reorder"
        >
          <svg
            width="10"
            height="16"
            viewBox="0 0 10 16"
            fill="currentColor"
            className="text-muted-foreground"
          >
            <circle cx="2" cy="2" r="1.5" />
            <circle cx="8" cy="2" r="1.5" />
            <circle cx="2" cy="8" r="1.5" />
            <circle cx="8" cy="8" r="1.5" />
            <circle cx="2" cy="14" r="1.5" />
            <circle cx="8" cy="14" r="1.5" />
          </svg>
        </button>

        <div className="p-4">
          {/* Type badge */}
          <div className="mb-3 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">
              {TYPE_ICON[type]}
              {TYPE_LABEL[type]}
            </span>
            <div className="flex items-center gap-2">
              <label className="flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground">
                <input
                  type="checkbox"
                  checked={required}
                  onChange={(e) => updateAttributes({ required: e.target.checked })}
                  className="size-3.5 accent-[var(--color-accent)]"
                />
                Required
              </label>
              <button
                onMouseDown={(e) => {
                  e.preventDefault();
                  deleteNode();
                }}
                className="rounded p-1 text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100"
                aria-label="Delete question"
              >
                <Trash2 className="size-3.5" strokeWidth={1.5} />
              </button>
            </div>
          </div>

          {/* Question label */}
          <input
            type="text"
            value={label}
            onChange={(e) => updateAttributes({ label: e.target.value })}
            placeholder="Question label…"
            className="w-full bg-transparent text-base font-medium text-foreground placeholder:text-muted-foreground/50 focus:outline-none"
          />

          {/* Type-specific preview */}
          <div className="mt-3">
            {type === "short_text" && (
              <div className="h-9 rounded-lg border border-dashed border-border bg-muted/40" />
            )}
            {type === "long_text" && (
              <div className="h-20 rounded-lg border border-dashed border-border bg-muted/40" />
            )}
            {type === "email" && (
              <div className="h-9 rounded-lg border border-dashed border-border bg-muted/40" />
            )}
            {type === "number" && (
              <div className="h-9 w-32 rounded-lg border border-dashed border-border bg-muted/40" />
            )}
            {type === "date" && (
              <div className="h-9 w-40 rounded-lg border border-dashed border-border bg-muted/40" />
            )}
            {type === "rating" && (
              <div className="flex gap-1">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className="size-6 text-muted-foreground/30"
                    strokeWidth={1.5}
                  />
                ))}
              </div>
            )}
            {isChoice && (
              <div className="space-y-2">
                {options.map((opt, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="flex size-4 shrink-0 items-center justify-center">
                      {type === "single_choice" ? (
                        <span className="size-3.5 rounded-full border border-muted-foreground/40" />
                      ) : (
                        <span className="size-3.5 rounded border border-muted-foreground/40" />
                      )}
                    </span>
                    <input
                      type="text"
                      value={opt}
                      onChange={(e) => updateOption(i, e.target.value)}
                      className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none"
                    />
                    {options.length > 1 && (
                      <button
                        onMouseDown={(e) => {
                          e.preventDefault();
                          removeOption(i);
                        }}
                        className="text-muted-foreground hover:text-foreground"
                      >
                        <X className="size-3" strokeWidth={1.5} />
                      </button>
                    )}
                  </div>
                ))}
                <button
                  onMouseDown={(e) => {
                    e.preventDefault();
                    addOption();
                  }}
                  className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                >
                  <Plus className="size-3.5" strokeWidth={1.5} />
                  Add option
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </NodeViewWrapper>
  );
}
