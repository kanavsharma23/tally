"use client";

import { Download } from "lucide-react";

interface Block { id: string; label: string }
interface Row { id: string; created_at: string; data: Record<string, unknown> }

export function CsvExportButton({ formTitle, blocks, responses }: {
  formTitle: string;
  blocks: Block[];
  responses: Row[];
}) {
  function download() {
    const headers = ["id", "submitted_at", ...blocks.map((b) => b.label)];
    const rows = responses.map((r) => [
      r.id,
      new Date(r.created_at).toISOString(),
      ...blocks.map((b) => {
        const v = r.data[b.id];
        if (v === null || v === undefined) return "";
        if (Array.isArray(v)) return v.join("; ");
        return String(v).replace(/"/g, '""');
      }),
    ]);

    const csv = [headers, ...rows]
      .map((row) => row.map((c) => `"${c}"`).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${formTitle.replace(/\s+/g, "-").toLowerCase()}-responses.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <button
      onClick={download}
      className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-[13px] font-medium text-foreground shadow-sm transition-colors hover:bg-secondary"
    >
      <Download className="size-3.5" strokeWidth={1.5} />
      Export CSV
    </button>
  );
}
