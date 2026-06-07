import { generateObject } from "ai";
import { openai } from "@ai-sdk/openai";
import { z } from "zod";
import { inngest } from "../client";
import { createAdminClient } from "@/lib/supabase/admin";

const MODEL = "gpt-4o";

const FREE_TEXT = new Set(["short_text", "long_text"]);
const MCQ_TYPES = new Set(["single_choice", "multi_choice"]);

const aggregateSchema = z.object({
  themes: z
    .array(
      z.object({
        name: z.string(),
        count: z.number().int().min(1),
        sample_quotes: z.array(z.string()).max(2),
      }),
    )
    .max(8),
  notable_quotes: z.array(z.string()).max(4),
  outliers: z.array(z.string()).max(3),
  follow_up_questions: z.array(z.string()).max(3),
  cross_segmentation: z
    .array(
      z.object({
        segment_label: z.string(),
        key_themes: z.array(z.string()).max(3),
        response_count: z.number().int().min(1),
        representative_quote: z.string().optional(),
      }),
    )
    .max(6),
});

export type AggregateResult = z.infer<typeof aggregateSchema>;

interface Block {
  id: string;
  type: string;
  label: string;
  options?: string[];
}

export const aggregateAnalysis = inngest.createFunction(
  {
    id: "aggregate-analysis",
    triggers: [{ event: "aggregate.requested" }],
    retries: 2,
    concurrency: { limit: 2 },
  },
  async ({ event, step }) => {
    const { form_id } = event.data as { form_id: string };
    const admin = createAdminClient();

    // ── 1. Load everything in one batch ────────────────────────────────────
    const { title, blocks, responses } = await step.run("load-data", async () => {
      const [{ data: form }, { data: rows }] = await Promise.all([
        admin.from("forms").select("title, schema").eq("id", form_id).single(),
        admin
          .from("responses")
          .select("id, data, insights(extracted, sentiment)")
          .eq("form_id", form_id),
      ]);
      const blocks: Block[] =
        (form?.schema as { blocks?: Block[] })?.blocks ?? [];
      return { title: (form?.title as string) ?? "Survey", blocks, responses: rows ?? [] };
    });

    if (responses.length < 2) return { skipped: true };

    // ── 2. Build prompt strings (cheap — no LLM) ───────────────────────────
    const { questionsText, responseSummaries, rawTextAnswers } =
      await step.run("build-prompt-data", async () => {
        const questionsText = blocks
          .map(
            (b) =>
              `- "${b.label}" (${b.type}${b.options ? ": " + b.options.join(", ") : ""})`,
          )
          .join("\n");

        const responseSummaries = responses
          .map((r, i) => {
            const data = r.data as Record<string, unknown>;
            const mcqParts = blocks
              .filter((b) => MCQ_TYPES.has(b.type))
              .map((b) => `${b.label}="${data[b.id] ?? "N/A"}"`)
              .join(", ");
            const ins = (r.insights as Array<{ extracted: Record<string,string>|null; sentiment: string|null }>)?.[0];
            const ext = ins?.extracted
              ? Object.entries(ins.extracted)
                  .map(([k, v]) => `${k}: ${v}`)
                  .join(", ")
              : "";
            return `R${i + 1}: ${mcqParts || "no MCQ"} | sentiment: ${ins?.sentiment ?? "N/A"} | ${ext || "no extraction"}`;
          })
          .join("\n");

        const rawTextAnswers = blocks
          .filter((b) => FREE_TEXT.has(b.type))
          .flatMap((b) =>
            responses
              .filter((r) => (r.data as Record<string, unknown>)[b.id])
              .map(
                (r, i) =>
                  `R${i + 1} "${b.label}": "${(r.data as Record<string, unknown>)[b.id]}"`,
              ),
          )
          .join("\n");

        return { questionsText, responseSummaries, rawTextAnswers };
      });

    // ── 3. LLM aggregate (stronger model) ──────────────────────────────────
    const result = await step.run("llm-aggregate", async () => {
      const { object } = await generateObject({
        model: openai(MODEL),
        schema: aggregateSchema,
        prompt: `You are an expert survey analyst. Analyze the following survey data.

Survey: "${title}" (${responses.length} responses)

Questions:
${questionsText}

Per-response summary (MCQ answers | sentiment | extracted insights):
${responseSummaries}

Raw text answers:
${rawTextAnswers}

Produce ranked themes with counts and sample quotes, notable verbatim quotes, outlier observations, 2-3 follow-up questions, and cross-segmentation insights showing how themes differ between respondent segments (by MCQ choice or sentiment). Aim for genuine patterns, not just percentages.`,
      });
      return object;
    });

    // ── 4. Upsert — idempotent on form_id UNIQUE ───────────────────────────
    await step.run("upsert-aggregate", async () => {
      await admin.from("aggregates").upsert(
        {
          form_id,
          summary: result,
          theme_counts: result.themes,
          generated_at: new Date().toISOString(),
        },
        { onConflict: "form_id" },
      );
    });

    return { form_id, themes: result.themes.length };
  },
);
