"use client";

import { useState } from "react";
import { FieldRenderer } from "./field-renderer";
import { buildSubmissionSchema } from "@/lib/schema";
import type { BlockType } from "@/types/database";
import { CheckCircle } from "lucide-react";

interface Block {
  id: string;
  type: BlockType;
  label: string;
  required: boolean;
  options?: string[];
}

interface PublicFormProps {
  formId: string;
  title: string;
  blocks: Block[];
}

type AnswerValue = string | string[] | number | undefined;

export function PublicForm({ formId, title, blocks }: PublicFormProps) {
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  function setAnswer(blockId: string, value: AnswerValue) {
    setAnswers((prev) => ({ ...prev, [blockId]: value }));
    if (errors[blockId]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[blockId];
        return next;
      });
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setServerError(null);

    // Client-side validation (same Zod schema as server)
    const schema = buildSubmissionSchema(blocks);
    const result = schema.safeParse(answers);

    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      const flat = result.error.flatten().fieldErrors;
      for (const [key, msgs] of Object.entries(flat)) {
        if (msgs && msgs.length > 0) fieldErrors[key] = msgs[0];
      }
      setErrors(fieldErrors);
      // Scroll to first error
      const firstKey = Object.keys(fieldErrors)[0];
      document.getElementById(`field-${firstKey}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/responses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ formId, answers: result.data }),
      });

      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        // Server returned field-level issues
        if (json.issues && typeof json.issues === "object") {
          setErrors(
            Object.fromEntries(
              Object.entries(json.issues as Record<string, string[]>).map(
                ([k, msgs]) => [k, Array.isArray(msgs) ? msgs[0] : String(msgs)],
              ),
            ),
          );
        } else {
          setServerError(json.error ?? "Something went wrong. Please try again.");
        }
        return;
      }

      setSubmitted(true);
    } catch {
      setServerError("Network error. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <div className="flex size-16 items-center justify-center rounded-full bg-[var(--accent-tint)]">
          <CheckCircle className="size-8 text-[var(--accent)]" strokeWidth={1.5} />
        </div>
        <h2 className="mt-6 font-display text-3xl font-semibold tracking-tight text-[var(--ink)]">
          Response received
        </h2>
        <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-[var(--muted)]">
          Thank you for taking the time to fill this out. Your response has been
          recorded.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="mb-10">
        <h1 className="font-display text-4xl font-semibold leading-tight tracking-tight text-[var(--ink)]">
          {title}
        </h1>
        <div className="mt-4 h-px bg-[var(--border)]" />
      </div>

      {blocks.length === 0 ? (
        <p className="text-[var(--muted)]">This form has no questions yet.</p>
      ) : (
        <div className="flex flex-col gap-8">
          {blocks.map((block) => (
            <div key={block.id} id={`field-${block.id}`}>
              <FieldRenderer
                block={block}
                value={answers[block.id]}
                onChange={(val) => setAnswer(block.id, val)}
                error={errors[block.id]}
              />
            </div>
          ))}
        </div>
      )}

      {serverError && (
        <p className="mt-6 rounded-lg border border-[var(--danger)]/30 bg-[var(--danger)]/8 px-4 py-3 text-[14px] text-[var(--danger)]">
          {serverError}
        </p>
      )}

      <div className="mt-10">
        <button
          type="submit"
          disabled={submitting || blocks.length === 0}
          className="inline-flex h-11 items-center gap-2 rounded-lg bg-[var(--accent)] px-8 text-[15px] font-medium text-white shadow-sm transition-all hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2"
        >
          {submitting ? "Submitting…" : "Submit"}
        </button>
      </div>
    </form>
  );
}
