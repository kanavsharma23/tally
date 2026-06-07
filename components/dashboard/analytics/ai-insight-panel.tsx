import type { AggregateResult } from "@/inngest/functions/aggregate-analysis";
import type { SentimentCounts } from "@/lib/analytics";

function SentimentBar({ counts, total }: { counts: SentimentCounts; total: number }) {
  if (total === 0) return null;
  const pct = (n: number) => Math.round((n / total) * 100);
  return (
    <div className="mt-4">
      <p className="mb-2 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
        Sentiment distribution
      </p>
      <div className="flex h-3 w-full overflow-hidden rounded-full">
        <div style={{ width: `${pct(counts.positive)}%` }} className="bg-[var(--chart-1)]" />
        <div style={{ width: `${pct(counts.neutral)}%` }} className="bg-[var(--chart-2)] opacity-60" />
        <div style={{ width: `${pct(counts.negative)}%` }} className="bg-destructive opacity-70" />
      </div>
      <div className="mt-1.5 flex gap-4 font-mono text-[11px] text-muted-foreground">
        <span className="text-[var(--chart-1)]">▮ {pct(counts.positive)}% positive</span>
        <span>▮ {pct(counts.neutral)}% neutral</span>
        <span className="text-destructive">▮ {pct(counts.negative)}% negative</span>
      </div>
    </div>
  );
}

export function AiInsightPanel({
  aggregate,
  sentimentCounts,
  totalResponses,
}: {
  aggregate: AggregateResult;
  sentimentCounts: SentimentCounts;
  totalResponses: number;
}) {
  return (
    <div className="space-y-8">
      {/* Themes */}
      <div>
        <p className="mb-3 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
          Top themes
        </p>
        <div className="space-y-2">
          {aggregate.themes.map((theme, i) => (
            <div key={i}>
              <div className="mb-1 flex items-center justify-between">
                <span className="text-[14px] font-medium text-foreground">{theme.name}</span>
                <span className="font-mono text-[12px] tabular-nums text-muted-foreground">
                  {theme.count} {theme.count === 1 ? "response" : "responses"}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{
                    width: `${Math.round((theme.count / totalResponses) * 100)}%`,
                  }}
                />
              </div>
              {theme.sample_quotes.length > 0 && (
                <p className="mt-1 text-[12px] italic text-muted-foreground">
                  "{theme.sample_quotes[0]}"
                </p>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Sentiment bar */}
      <SentimentBar counts={sentimentCounts} total={totalResponses} />

      {/* Cross-segmentation */}
      {aggregate.cross_segmentation.length > 0 && (
        <div>
          <p className="mb-3 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
            Cross-segmentation
          </p>
          <div className="space-y-3">
            {aggregate.cross_segmentation.map((seg, i) => (
              <div key={i} className="rounded-lg border border-border bg-secondary/40 p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-[13px] font-medium text-foreground">{seg.segment_label}</p>
                  <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                    n={seg.response_count}
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {seg.key_themes.map((t, j) => (
                    <span key={j} className="rounded-full bg-accent px-2.5 py-0.5 text-[12px] text-accent-foreground">
                      {t}
                    </span>
                  ))}
                </div>
                {seg.representative_quote && (
                  <p className="mt-2 text-[12px] italic text-muted-foreground">
                    "{seg.representative_quote}"
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Notable quotes */}
      {aggregate.notable_quotes.length > 0 && (
        <div>
          <p className="mb-3 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
            Notable quotes
          </p>
          <div className="space-y-2">
            {aggregate.notable_quotes.map((q, i) => (
              <blockquote key={i} className="border-l-2 border-primary pl-4 text-[14px] italic text-foreground">
                "{q}"
              </blockquote>
            ))}
          </div>
        </div>
      )}

      {/* Follow-ups */}
      {aggregate.follow_up_questions.length > 0 && (
        <div>
          <p className="mb-3 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
            Suggested follow-up questions
          </p>
          <ol className="space-y-1.5">
            {aggregate.follow_up_questions.map((q, i) => (
              <li key={i} className="flex gap-2.5 text-[14px] text-foreground">
                <span className="shrink-0 font-mono text-[12px] text-muted-foreground">{i + 1}.</span>
                {q}
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Outliers */}
      {aggregate.outliers.length > 0 && (
        <div>
          <p className="mb-3 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
            Outliers
          </p>
          <ul className="space-y-1.5">
            {aggregate.outliers.map((o, i) => (
              <li key={i} className="text-[13px] text-muted-foreground">
                · {o}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
