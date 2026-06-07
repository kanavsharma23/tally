import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { ResponsesTable } from "@/components/dashboard/responses-table";
import { ArrowLeft, Pencil } from "lucide-react";

interface Props {
  params: Promise<{ formId: string }>;
}

export default async function ResponsesPage({ params }: Props) {
  const { formId } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/sign-in");

  const { data: form } = await supabase
    .from("forms")
    .select("id, title, schema, status, owner_id")
    .eq("id", formId)
    .single();

  if (!form || form.owner_id !== user.id) notFound();

  const { data: responses } = await supabase
    .from("responses")
    .select("id, created_at, data, insights(extracted, sentiment, model)")
    .eq("form_id", formId)
    .order("created_at", { ascending: false });

  const schema = form.schema as {
    blocks?: Array<{ id: string; label: string; type: string }>;
  };
  const blocks = schema.blocks ?? [];

  return (
    <div>
      {/* Breadcrumb nav */}
      <div className="mb-6 flex items-center gap-3 text-sm text-muted-foreground">
        <Link href="/dashboard" className="flex items-center gap-1.5 hover:text-foreground transition-colors">
          <ArrowLeft className="size-3.5" strokeWidth={1.5} />
          Dashboard
        </Link>
        <span className="text-border">/</span>
        <Link href={`/builder/${formId}`} className="flex items-center gap-1 hover:text-foreground transition-colors">
          <Pencil className="size-3" strokeWidth={1.5} />
          {form.title}
        </Link>
        <span className="text-border">/</span>
        <span className="text-foreground">Responses</span>
      </div>

      <div className="mb-8 flex items-end justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-faint">
            Responses
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight">
            {form.title}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono text-[13px] tabular-nums text-muted-foreground">
            {responses?.length ?? 0}{" "}
            {(responses?.length ?? 0) === 1 ? "response" : "responses"}
          </span>
          {form.status === "published" && (
            <Link
              href={`/f/${formId}`}
              target="_blank"
              className="text-[13px] text-accent underline-offset-2 hover:underline"
            >
              Public link ↗
            </Link>
          )}
        </div>
      </div>

      <ResponsesTable
        blocks={blocks}
        responses={
          (responses ?? []) as Array<{
            id: string;
            created_at: string;
            data: Record<string, unknown>;
            insights: Array<{
              extracted: Record<string, string> | null;
              sentiment: string | null;
              model: string | null;
            }>;
          }>
        }
      />
    </div>
  );
}
