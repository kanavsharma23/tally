import { generateObject } from "ai";
import { openai } from "@ai-sdk/openai";
import { z } from "zod";
import { inngest, type ResponseCreatedData } from "../client";
import { createAdminClient } from "@/lib/supabase/admin";

const MODEL = "gpt-4o-mini";

// Only run LLM extraction on answer types that contain natural language.
// Structured choices, ratings, and dates are aggregated with SQL in Phase 5.
const FREE_TEXT_TYPES = new Set(["short_text", "long_text"]);

interface Block {
  id: string;
  type: string;
  label: string;
  analysis?: { extract: string[] };
}

export const extractInsights = inngest.createFunction(
  {
    id: "extract-insights",
    triggers: [{ event: "response.created" }],
    retries: 3,
    concurrency: { limit: 3 }, // stay within Anthropic rate limits
  },
  async ({ event, step }) => {
    const { response_id, form_id } = event.data as ResponseCreatedData;
    const admin = createAdminClient();

    // ── 1. Load response + form schema ───────────────────────────────────────
    const { answers, freeTextBlocks } = await step.run("load-data", async () => {
      const [{ data: resp }, { data: form }] = await Promise.all([
        admin.from("responses").select("data").eq("id", response_id).single(),
        admin.from("forms").select("schema").eq("id", form_id).single(),
      ]);

      const blocks: Block[] =
        (form?.schema as { blocks?: Block[] })?.blocks ?? [];

      const freeTextBlocks = blocks.filter(
        (b) =>
          FREE_TEXT_TYPES.has(b.type) &&
          resp?.data &&
          typeof (resp.data as Record<string, unknown>)[b.id] === "string" &&
          ((resp.data as Record<string, unknown>)[b.id] as string).trim() !== "",
      );

      return {
        answers: (resp?.data ?? {}) as Record<string, string>,
        freeTextBlocks,
      };
    });

    if (freeTextBlocks.length === 0) {
      return { skipped: true, reason: "no free-text answers" };
    }

    // ── 2. Call the LLM — one structured extraction across all free-text ─────
    const result = await step.run("llm-extract", async () => {
      const answersText = freeTextBlocks
        .map((b) => `Q: ${b.label}\nA: ${answers[b.id]}`)
        .join("\n\n");

      const fieldsToExtract = [
        ...new Set(freeTextBlocks.flatMap((b) => b.analysis?.extract ?? [])),
      ];

      const fieldInstruction =
        fieldsToExtract.length > 0
          ? `Extract these named fields: ${fieldsToExtract.join(", ")}.`
          : "Summarise the key insight in one concise phrase under the key \"insight\".";

      const { object } = await generateObject({
        model: openai(MODEL),
        schema: z.object({
          extracted: z.record(z.string(), z.string()),
          sentiment: z.enum(["positive", "neutral", "negative"]),
        }),
        prompt: `You are a survey analyst. ${fieldInstruction}
Determine the overall sentiment (positive / neutral / negative).

${answersText}`,
      });

      return object;
    });

    // ── 3. Upsert — idempotent on response_id (UNIQUE constraint) ───────────
    await step.run("upsert-insight", async () => {
      await admin.from("insights").upsert(
        {
          response_id,
          extracted: result.extracted,
          sentiment: result.sentiment,
          model: MODEL,
        },
        { onConflict: "response_id" },
      );
    });

    return { response_id, sentiment: result.sentiment };
  },
);
