"use client";

import { InboxIcon } from "lucide-react";

interface Block {
  id: string;
  label: string;
  type: string;
}

interface Insight {
  extracted: Record<string, string> | null;
  sentiment: string | null;
  model: string | null;
}

interface ResponseRow {
  id: string;
  created_at: string;
  data: Record<string, unknown>;
  insights: Insight[];
}

interface ResponsesTableProps {
  blocks: Block[];
  responses: ResponseRow[];
}

function cellValue(val: unknown): string {
  if (val === null || val === undefined || val === "") return "—";
  if (Array.isArray(val)) return val.join(", ");
  return String(val);
}

const SENTIMENT_STYLES: Record<string, string> = {
  positive: "bg-[var(--accent-tint)] text-[var(--accent)]",
  neutral:  "bg-[var(--surface-2)] text-[var(--muted)]",
  negative: "bg-red-50 text-[var(--danger)] dark:bg-red-950/20",
};

function SentimentBadge({ sentiment }: { sentiment: string | null }) {
  const s = sentiment ?? "neutral";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 font-mono text-[11px] font-medium ${
        SENTIMENT_STYLES[s] ?? SENTIMENT_STYLES.neutral
      }`}
    >
      {s}
    </span>
  );
}

function InsightCell({ insight }: { insight: Insight | undefined }) {
  if (!insight) {
    return (
      <span className="animate-pulse font-mono text-[12px] text-[var(--faint)]">
        analyzing…
      </span>
    );
  }

  const fields = Object.entries(insight.extracted ?? {}).slice(0, 4);

  return (
    <div className="flex flex-col gap-1.5">
      <SentimentBadge sentiment={insight.sentiment} />
      {fields.map(([key, val]) => (
        <p key={key} className="max-w-[220px] truncate text-[12px] leading-snug text-[var(--muted)]">
          <span className="font-mono text-[var(--faint)]">{key}:</span>{" "}
          {val}
        </p>
      ))}
    </div>
  );
}

export function ResponsesTable({ blocks, responses }: ResponsesTableProps) {
  if (responses.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border)] py-24 text-center">
        <div className="flex size-14 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          <InboxIcon className="size-7 text-[var(--muted)]" strokeWidth={1.5} />
        </div>
        <h3 className="mt-5 font-display text-xl font-semibold tracking-tight text-[var(--ink)]">
          No responses yet
        </h3>
        <p className="mt-2 max-w-xs text-[14px] leading-relaxed text-[var(--muted)]">
          Share the public link and responses will appear here as they come in.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-[var(--border)]">
      <table className="w-full border-collapse text-[14px]">
        <thead>
          <tr className="border-b border-[var(--border)] bg-[var(--surface-2)]">
            <th className="whitespace-nowrap px-4 py-3 text-left font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
              #
            </th>
            <th className="whitespace-nowrap px-4 py-3 text-left font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
              Submitted
            </th>
            {blocks.map((block) => (
              <th
                key={block.id}
                className="whitespace-nowrap px-4 py-3 text-left font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]"
              >
                {block.label || block.id}
              </th>
            ))}
            <th className="whitespace-nowrap px-4 py-3 text-left font-mono text-[11px] uppercase tracking-wider text-[var(--accent)]">
              AI Insight
            </th>
          </tr>
        </thead>
        <tbody>
          {responses.map((row, idx) => {
            const submitted = new Date(row.created_at).toLocaleString("en-US", {
              month: "short",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
            });
            const isEven = idx % 2 === 0;
            const insight = row.insights?.[0];

            return (
              <tr
                key={row.id}
                className={`border-b border-[var(--border)] transition-colors last:border-0 hover:bg-[var(--accent-tint)] ${
                  isEven ? "bg-[var(--surface)]" : "bg-[var(--surface-2)]"
                }`}
              >
                <td className="px-4 py-3 font-mono text-[13px] tabular-nums text-[var(--faint)]">
                  {idx + 1}
                </td>
                <td className="whitespace-nowrap px-4 py-3 font-mono text-[13px] tabular-nums text-[var(--muted)]">
                  {submitted}
                </td>
                {blocks.map((block) => (
                  <td
                    key={block.id}
                    className="max-w-[280px] truncate px-4 py-3 text-[var(--ink)]"
                    title={cellValue(row.data[block.id])}
                  >
                    {cellValue(row.data[block.id])}
                  </td>
                ))}
                <td className="px-4 py-3 align-top">
                  <InsightCell insight={insight} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
