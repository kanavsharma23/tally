"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

export function NewFormButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function createForm() {
    setLoading(true);
    try {
      const res = await fetch("/api/forms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Untitled form" }),
      });
      if (!res.ok) throw new Error("Failed to create form");
      const { id } = await res.json();
      router.push(`/builder/${id}`);
    } catch {
      setLoading(false);
    }
  }

  return (
    <Button onClick={createForm} disabled={loading} className="gap-1.5">
      <Plus className="size-4" strokeWidth={1.5} />
      {loading ? "Creating…" : "New form"}
    </Button>
  );
}
