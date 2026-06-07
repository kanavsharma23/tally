import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Pencil, ChartColumnBig, InboxIcon, SparklesIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { computeFormStats } from "@/lib/analytics";
import type { Block } from "@/lib/analytics";
import { AiInsightPanel } from "@/components/dashboard/analytics/ai-insight-panel";
import { McqBarChart, RatingBarChart } from "@/components/dashboard/analytics/mcq-chart";
import { RegenerateButton } from "@/components/dashboard/analytics/regenerate-button";
import { CsvExportButton } from "@/components/dashboard/analytics/csv-export-button";
import type { AggregateResult } from "@/inngest/functions/aggregate-analysis";

interface Props { params: Promise<{ formId: string }> }

export default async function AnalyticsPage({ params }: Props) {
  const { formId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/sign-in");

  const { data: form } = await supabase
    .from("forms")
    .select("id, title, schema, status, owner_id")
    .eq("id", formId)
    .single();
  if (!form || form.owner_id !== user.id) notFound();

  const admin = createAdminClient();

  const [{ data: responses }, { data: aggregateRow }] = await Promise.all([
    admin
      .from("responses")
      .select("id, created_at, data, insights(sentiment)")
      .eq("form_id", formId)
      .order("created_at", { ascending: false }),
    admin.from("aggregates").select("summary, generated_at").eq("form_id", formId).maybeSingle(),
  ]);

  const schema = form.schema as { blocks?: Block[] };
  const blocks = schema.blocks ?? [];
  const rows = (responses ?? []) as Array<{ id: string; created_at: string; data: Record<string, unknown>; insights: Array<{ sentiment: string | null }> }>;
  const insightsList = rows.flatMap((r) => r.insights ?? []);
  const stats = computeFormStats(blocks, rows, insightsList);

  const aggregate = aggregateRow?.summary as AggregateResult | null;
  const generatedAt = aggregateRow?.generated_at ?? null;

  const newSinceGeneration = generatedAt
    ? rows.filter((r) => r.created_at > generatedAt).length
    : rows.length;
  const isStale = newSinceGeneration >= 5;

  const csvRows = rows.map((r) => ({ id: r.id, created_at: r.created_at, data: r.data }));

  return (
    <div className="space-y-10">
      {/* Breadcrumb */}
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <Link href="/dashboard" className="flex items-center gap-1.5 hover:text-foreground transition-colors">
          <ArrowLeft className="size-3.5" strokeWidth={1.5} />Dashboard
        </Link>
        <span>/</span>
        <Link href={`/builder/${formId}`} className="flex items-center gap-1 hover:text-foreground transition-colors">
          <Pencil className="size-3" strokeWidth={1.5} />{form.title}
        </Link>
        <span>/</span>
        <span className="text-foreground">Analytics</span>
      </div>

      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">Analytics</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight">{form.title}</h1>
        </div>
        <div className="flex items-center gap-3">
          <CsvExportButton formTitle={form.title} blocks={blocks.map((b) => ({ id: b.id, label: b.label }))} responses={csvRows} />
          <Link href={`/dashboard/forms/${formId}/responses`} className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-[13px] font-medium shadow-sm hover:bg-secondary transition-colors">
            <ChartColumnBig className="size-3.5" strokeWidth={1.5} />Responses
          </Link>
        </div>
      </div>

      {/* Hero metrics */}
      {stats.totalResponses === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border py-24 text-center">
          <InboxIcon className="mx-auto size-10 text-muted-foreground" strokeWidth={1.5} />
          <h2 className="mt-5 font-display text-xl font-semibold">No responses yet</h2>
          <p className="mt-2 max-w-xs text-[14px] text-muted-foreground">Share the public link to start collecting responses.</p>
          {form.status === "published" && (
            <Link href={`/f/${formId}`} target="_blank" className="mt-4 text-[13px] text-primary underline-offset-2 hover:underline">
              Open public form ↗
            </Link>
          )}
        </div>
      ) : (
        <>
          {/* Hero row */}
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: "Total responses", value: String(stats.totalResponses) },
              { label: "Positive sentiment", value: `${stats.positiveRate}%` },
              { label: "Insights ready", value: `${insightsList.length}/${stats.totalResponses}` },
            ].map(({ label, value }) => (
              <div key={label} className="rounded-xl border border-border bg-card p-6 shadow-sm">
                <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">{label}</p>
                <p className="mt-2 font-display text-4xl font-semibold tabular-nums tracking-tight text-foreground">
                  {value}
                </p>
              </div>
            ))}
          </div>

          {/* AI Analysis panel */}
          <div className="rounded-xl border border-border bg-card shadow-sm">
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <div className="flex items-center gap-2">
                <SparklesIcon className="size-4 text-primary" strokeWidth={1.5} />
                <h2 className="font-display text-lg font-semibold">AI Analysis</h2>
                {generatedAt && (
                  <span className="font-mono text-[11px] text-muted-foreground">
                    · generated {new Date(generatedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3">
                {isStale && (
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {newSinceGeneration} new responses
                  </span>
                )}
                <RegenerateButton formId={formId} label={aggregate ? "Regenerate" : "Generate analysis"} />
              </div>
            </div>

            <div className="p-6">
              {!aggregate ? (
                <div className="py-10 text-center">
                  <SparklesIcon className="mx-auto size-8 text-muted-foreground" strokeWidth={1} />
                  <h3 className="mt-4 font-display text-lg font-semibold">Analysis not generated yet</h3>
                  <p className="mt-2 text-[14px] text-muted-foreground max-w-sm mx-auto">
                    Click "Generate analysis" to run a deep AI analysis across all responses — themes, sentiment, cross-segmentation, and follow-up suggestions.
                  </p>
                </div>
              ) : (
                <AiInsightPanel
                  aggregate={aggregate}
                  sentimentCounts={stats.sentimentCounts}
                  totalResponses={stats.totalResponses}
                />
              )}
            </div>
          </div>

          {/* MCQ charts */}
          {stats.mcqStats.length > 0 && (
            <div>
              <h2 className="mb-4 font-display text-xl font-semibold">Response distributions</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {stats.mcqStats.map((s) => <McqBarChart key={s.blockId} stat={s} />)}
                {stats.ratingStats.map((s) => <RatingBarChart key={s.blockId} stat={s} />)}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
