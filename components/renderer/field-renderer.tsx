"use client";

import type { BlockType } from "@/types/database";

interface Block {
  id: string;
  type: BlockType;
  label: string;
  required: boolean;
  options?: string[];
}

interface FieldRendererProps {
  block: Block;
  value: string | string[] | number | undefined;
  onChange: (value: string | string[] | number) => void;
  error?: string;
}

export function FieldRenderer({ block, value, onChange, error }: FieldRendererProps) {
  const baseInput =
    "w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-base text-[var(--ink)] placeholder:text-[var(--faint)] transition-all focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:ring-offset-0 focus:border-[var(--accent)]";

  const errorInput = error ? "border-[var(--danger)] focus:ring-[var(--danger)]" : "";

  return (
    <div className="flex flex-col gap-2">
      <label className="flex items-start gap-1 text-[15px] font-medium leading-snug text-[var(--ink)]">
        {block.label || "Untitled question"}
        {block.required && (
          <span className="ml-0.5 text-[var(--danger)]" aria-hidden>*</span>
        )}
      </label>

      {block.type === "short_text" && (
        <input
          type="text"
          value={(value as string) ?? ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Your answer…"
          aria-required={block.required}
          className={`${baseInput} ${errorInput}`}
        />
      )}

      {block.type === "long_text" && (
        <textarea
          value={(value as string) ?? ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Your answer…"
          rows={4}
          aria-required={block.required}
          className={`${baseInput} ${errorInput} resize-none`}
        />
      )}

      {block.type === "email" && (
        <input
          type="email"
          value={(value as string) ?? ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder="you@example.com"
          aria-required={block.required}
          className={`${baseInput} ${errorInput}`}
        />
      )}

      {block.type === "number" && (
        <input
          type="number"
          value={(value as number) ?? ""}
          onChange={(e) => onChange(Number(e.target.value))}
          placeholder="0"
          aria-required={block.required}
          className={`${baseInput} ${errorInput} w-40`}
        />
      )}

      {block.type === "date" && (
        <input
          type="date"
          value={(value as string) ?? ""}
          onChange={(e) => onChange(e.target.value)}
          aria-required={block.required}
          className={`${baseInput} ${errorInput} w-48`}
        />
      )}

      {block.type === "rating" && (
        <div className="flex gap-2" role="radiogroup" aria-label={block.label}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => onChange(n)}
              aria-checked={value === n}
              role="radio"
              className={`flex size-10 items-center justify-center rounded-lg border text-sm font-medium transition-colors ${
                value === n
                  ? "border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent)]"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
              }`}
            >
              {n}
            </button>
          ))}
        </div>
      )}

      {block.type === "single_choice" && block.options && (
        <div className="flex flex-col gap-2.5" role="radiogroup">
          {block.options.map((opt) => (
            <label
              key={opt}
              className="flex cursor-pointer items-center gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-3 transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-tint)]"
            >
              <input
                type="radio"
                name={block.id}
                value={opt}
                checked={value === opt}
                onChange={() => onChange(opt)}
                className="accent-[var(--accent)]"
              />
              <span className="text-[15px] text-[var(--ink)]">{opt}</span>
            </label>
          ))}
        </div>
      )}

      {block.type === "multi_choice" && block.options && (
        <div className="flex flex-col gap-2.5">
          {block.options.map((opt) => {
            const checked = Array.isArray(value) && value.includes(opt);
            return (
              <label
                key={opt}
                className="flex cursor-pointer items-center gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-3 transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-tint)]"
              >
                <input
                  type="checkbox"
                  value={opt}
                  checked={checked}
                  onChange={(e) => {
                    const prev = Array.isArray(value) ? value : [];
                    onChange(
                      e.target.checked
                        ? [...prev, opt]
                        : prev.filter((v) => v !== opt),
                    );
                  }}
                  className="accent-[var(--accent)]"
                />
                <span className="text-[15px] text-[var(--ink)]">{opt}</span>
              </label>
            );
          })}
        </div>
      )}

      {error && (
        <p className="text-[13px] text-[var(--danger)]" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
