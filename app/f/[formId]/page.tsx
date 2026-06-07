import { createAdminClient } from "@/lib/supabase/admin";
import { PublicForm } from "@/components/renderer/public-form";
import { ThemeToggle } from "@/components/theme-toggle";
import type { BlockType } from "@/types/database";

interface Props {
  params: Promise<{ formId: string }>;
}

export default async function PublicFormPage({ params }: Props) {
  const { formId } = await params;
  const admin = createAdminClient();

  const { data: form } = await admin
    .from("forms")
    .select("id, title, schema, status")
    .eq("id", formId)
    .single();

  if (!form || form.status !== "published") {
    return <UnavailablePage />;
  }

  const schema = form.schema as {
    title?: string;
    blocks?: Array<{
      id: string;
      type: string;
      label: string;
      required: boolean;
      options?: string[];
    }>;
  };

  const blocks = (schema.blocks ?? []).map((b) => ({
    ...b,
    type: b.type as BlockType,
  }));

  return (
    <div className="min-h-dvh bg-[var(--bg)]">
      {/* Slim top bar */}
      <header className="flex h-12 items-center justify-end border-b border-[var(--border)] bg-[var(--surface)] px-6">
        <ThemeToggle />
      </header>

      <main className="mx-auto w-full max-w-xl px-6 py-16">
        <PublicForm
          formId={form.id}
          title={form.title ?? schema.title ?? "Form"}
          blocks={blocks}
        />
      </main>

      {/* Footer */}
      <footer className="pb-12 text-center">
        <p className="font-sans text-[12px] text-[var(--faint)]">
          Powered by{" "}
          <span className="font-display font-medium tracking-tight">FormFlow</span>
        </p>
      </footer>
    </div>
  );
}

function UnavailablePage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-[var(--bg)] px-6 text-center">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-12 py-14 shadow-sm">
        <p className="font-mono text-[11px] uppercase tracking-widest text-[var(--faint)]">
          404
        </p>
        <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight text-[var(--ink)]">
          This form isn&apos;t available
        </h1>
        <p className="mt-3 max-w-xs text-[15px] leading-relaxed text-[var(--muted)]">
          The link may be incorrect, or the form hasn&apos;t been published yet.
        </p>
      </div>
      <p className="mt-8 font-sans text-[12px] text-[var(--faint)]">
        Powered by{" "}
        <span className="font-display font-medium tracking-tight">FormFlow</span>
      </p>
    </div>
  );
}
