"use client";

import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import {
  Type,
  AlignLeft,
  ListOrdered,
  CheckSquare,
  Star,
  Hash,
  Mail,
  Calendar,
} from "lucide-react";
import type { CommandItem } from "./extensions/slash-command";
import type { BlockType } from "@/types/database";

const ICONS: Record<BlockType, React.ReactNode> = {
  short_text: <Type className="size-4" strokeWidth={1.5} />,
  long_text: <AlignLeft className="size-4" strokeWidth={1.5} />,
  single_choice: <ListOrdered className="size-4" strokeWidth={1.5} />,
  multi_choice: <CheckSquare className="size-4" strokeWidth={1.5} />,
  rating: <Star className="size-4" strokeWidth={1.5} />,
  number: <Hash className="size-4" strokeWidth={1.5} />,
  email: <Mail className="size-4" strokeWidth={1.5} />,
  date: <Calendar className="size-4" strokeWidth={1.5} />,
  file: <AlignLeft className="size-4" strokeWidth={1.5} />,
};

interface SlashCommandListProps {
  items: CommandItem[];
  command: (item: CommandItem) => void;
}

export interface SlashCommandListRef {
  onKeyDown: (props: { event: KeyboardEvent }) => boolean;
}

export const SlashCommandList = forwardRef<
  SlashCommandListRef,
  SlashCommandListProps
>(({ items, command }, ref) => {
  const [selected, setSelected] = useState(0);
  const selectedRef = useRef(selected);
  selectedRef.current = selected;

  useEffect(() => {
    setSelected(0);
  }, [items]);

  const selectItem = useCallback(
    (index: number) => {
      const item = items[index];
      if (item) command(item);
    },
    [items, command]
  );

  useImperativeHandle(ref, () => ({
    onKeyDown({ event }) {
      if (event.key === "ArrowUp") {
        setSelected((i) => (i - 1 + items.length) % items.length);
        return true;
      }
      if (event.key === "ArrowDown") {
        setSelected((i) => (i + 1) % items.length);
        return true;
      }
      if (event.key === "Enter") {
        selectItem(selectedRef.current);
        return true;
      }
      return false;
    },
  }));

  if (!items.length) {
    return (
      <div className="rounded-lg border border-border bg-card px-3 py-2 text-sm text-muted-foreground shadow-lg">
        No results
      </div>
    );
  }

  return (
    <div className="w-64 rounded-lg border border-border bg-card shadow-lg">
      <p className="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        Question types
      </p>
      {items.map((item, i) => (
        <button
          key={item.type}
          onMouseDown={(e) => {
            e.preventDefault();
            selectItem(i);
          }}
          onMouseEnter={() => setSelected(i)}
          className={`flex w-full items-center gap-3 px-3 py-2 text-left transition-colors last:mb-1 ${
            i === selected
              ? "bg-accent text-accent-foreground"
              : "text-foreground hover:bg-accent/50"
          }`}
        >
          <span className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-background text-muted-foreground">
            {ICONS[item.type]}
          </span>
          <span className="flex flex-col">
            <span className="text-sm font-medium leading-tight">
              {item.title}
            </span>
            <span className="text-xs text-muted-foreground">
              {item.description}
            </span>
          </span>
        </button>
      ))}
    </div>
  );
});

SlashCommandList.displayName = "SlashCommandList";
