import { serve } from "inngest/next";
import { inngest } from "@/inngest/client";
import { extractInsights } from "@/inngest/functions/extract-insights";
import { aggregateAnalysis } from "@/inngest/functions/aggregate-analysis";

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [extractInsights, aggregateAnalysis],
});
