import Link from "next/link";
import { FileText, ArrowRight, BarChart2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { NewFormButton } from "@/components/dashboard/new-form-button";

type FormRow = {
  id: string;
  title: string;
  status: string;
  created_at: string;
};

function FormCard({ form }: { form: FormRow }) {
  const created = new Date(form.created_at).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div className="group flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-sm transition-all hover:border-ring/30 hover:shadow-md hover:ring-1 hover:ring-ring/15">
      <div className="flex items-start justify-between">
        <FileText
          className="mt-0.5 size-5 shrink-0 text-muted-foreground"
          strokeWidth={1.5}
        />
        <div className="flex items-center gap-1">
          {form.status === "published" && (
            <>
              <Link
                href={`/dashboard/forms/${form.id}/responses`}
                className="flex items-center gap-1 rounded-md px-2 py-1 text-[12px] text-muted-foreground transition-colors hover:bg-accent/10 hover:text-foreground"
                title="View responses"
              >
                <BarChart2 className="size-3.5" strokeWidth={1.5} />
                Responses
              </Link>
              <Link
                href={`/dashboard/forms/${form.id}/analytics`}
                className="flex items-center gap-1 rounded-md px-2 py-1 text-[12px] text-muted-foreground transition-colors hover:bg-accent/10 hover:text-foreground"
                title="Analytics"
              >
                Analytics
              </Link>
            </>
          )}
          <Link
            href={`/builder/${form.id}`}
            className="rounded-md p-1 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:text-foreground"
          >
            <ArrowRight className="size-4" strokeWidth={1.5} />
          </Link>
        </div>
      </div>

      <Link href={`/builder/${form.id}`} className="block">
        <p className="line-clamp-2 font-display font-medium leading-snug tracking-tight">
          {form.title}
        </p>
        <div className="mt-2 flex items-center gap-2">
          <span
            className={`rounded-full px-2 py-0.5 font-mono text-[11px] uppercase tracking-wide ${
              form.status === "published"
                ? "bg-accent text-accent-foreground"
                : "bg-secondary text-muted-foreground"
            }`}
          >
            {form.status}
          </span>
          <span className="font-mono text-[11px] tabular-nums text-faint">
            {created}
          </span>
        </div>
      </Link>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
        <FileText
          className="mx-auto size-10 text-muted-foreground"
          strokeWidth={1.5}
        />
      </div>
      <h2 className="mt-6 font-display text-2xl font-semibold tracking-tight">
        No forms yet
      </h2>
      <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted-foreground">
        Create your first form and start collecting insight instead of just
        data.
      </p>
      <div className="mt-6">
        <NewFormButton />
      </div>
    </div>
  );
}

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: forms } = await supabase
    .from("forms")
    .select("id, title, status, created_at")
    .order("created_at", { ascending: false });

  const list: FormRow[] = (forms ?? []) as FormRow[];

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl font-semibold tracking-tight">
          Your forms
        </h1>
        {list.length > 0 && <NewFormButton />}
      </div>

      {list.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((form) => (
            <FormCard key={form.id} form={form} />
          ))}
        </div>
      )}
    </div>
  );
}
