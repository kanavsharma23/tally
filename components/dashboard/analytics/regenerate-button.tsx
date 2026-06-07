"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";

export function RegenerateButton({ formId, label = "Regenerate analysis" }: { formId: string; label?: string }) {
  const [state, setState] = useState<"idle" | "loading" | "queued">("idle");
  const router = useRouter();

  async function trigger() {
    setState("loading");
    try {
      await fetch(`/api/analytics/${formId}/aggregate`, { method: "POST" });
      setState("queued");
      setTimeout(() => { router.refresh(); setState("idle"); }, 4000);
    } catch {
      setState("idle");
    }
  }

  if (state === "queued") {
    return (
      <p className="flex items-center gap-2 font-mono text-[12px] text-muted-foreground">
        <RefreshCw className="size-3.5 animate-spin" strokeWidth={1.5} />
        Generating… refresh in a moment
      </p>
    );
  }

  return (
    <button
      onClick={trigger}
      disabled={state === "loading"}
      className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-[13px] font-medium text-foreground shadow-sm transition-colors hover:bg-secondary disabled:opacity-50"
    >
      <RefreshCw className={`size-3.5 ${state === "loading" ? "animate-spin" : ""}`} strokeWidth={1.5} />
      {state === "loading" ? "Queuing…" : label}
    </button>
  );
}
