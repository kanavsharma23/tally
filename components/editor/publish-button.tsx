"use client";

import { useState } from "react";
import { Globe, Link as LinkIcon, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface PublishButtonProps {
  formId: string;
  initialStatus: string;
}

export function PublishButton({ formId, initialStatus }: PublishButtonProps) {
  const [status, setStatus] = useState(initialStatus);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const publicUrl = `${typeof window !== "undefined" ? window.location.origin : ""}/f/${formId}`;
  const isPublished = status === "published";

  async function handlePublish() {
    setLoading(true);
    try {
      const res = await fetch(`/api/forms/${formId}/publish`, {
        method: "POST",
      });
      if (res.ok) {
        setStatus("published");
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleCopyLink() {
    await navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (isPublished) {
    return (
      <div className="flex items-center gap-2">
        {/* Copy link button */}
        <button
          onClick={handleCopyLink}
          className="flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-[13px] font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
          title="Copy public link"
        >
          {copied ? (
            <>
              <Check className="size-3.5 text-[var(--accent)]" strokeWidth={2} />
              <span className="text-[var(--accent)]">Copied!</span>
            </>
          ) : (
            <>
              <LinkIcon className="size-3.5" strokeWidth={1.5} />
              Copy link
            </>
          )}
        </button>

        {/* Published badge */}
        <span className="flex items-center gap-1.5 rounded-full bg-[var(--accent-tint)] px-3 py-1.5 text-[12px] font-medium text-[var(--accent)]">
          <Globe className="size-3" strokeWidth={2} />
          Published
        </span>
      </div>
    );
  }

  return (
    <Button
      onClick={handlePublish}
      disabled={loading}
      size="sm"
      className="gap-1.5 bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)]"
    >
      {loading ? (
        <Loader2 className="size-3.5 animate-spin" strokeWidth={1.5} />
      ) : (
        <Globe className="size-3.5" strokeWidth={1.5} />
      )}
      Publish
    </Button>
  );
}
