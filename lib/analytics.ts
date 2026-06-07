export interface Block {
  id: string;
  type: string;
  label: string;
  options?: string[];
}

export interface MCQStat {
  blockId: string;
  label: string;
  type: "single_choice" | "multi_choice";
  options: string[];
  counts: Record<string, number>;
  total: number;
}

export interface RatingStat {
  blockId: string;
  label: string;
  distribution: Record<string, number>;
  average: number;
  total: number;
}

export interface SentimentCounts {
  positive: number;
  neutral: number;
  negative: number;
}

export interface FormStats {
  totalResponses: number;
  mcqStats: MCQStat[];
  ratingStats: RatingStat[];
  sentimentCounts: SentimentCounts;
  positiveRate: number; // 0-100
}

export function computeFormStats(
  blocks: Block[],
  responses: Array<{ data: Record<string, unknown> }>,
  insights: Array<{ sentiment: string | null }>,
): FormStats {
  const totalResponses = responses.length;

  // MCQ stats — pure JS, no LLM
  const mcqStats: MCQStat[] = [];
  for (const block of blocks) {
    if (block.type !== "single_choice" && block.type !== "multi_choice") continue;
    const counts: Record<string, number> = {};
    for (const opt of block.options ?? []) counts[opt] = 0;
    let total = 0;
    for (const r of responses) {
      const val = r.data[block.id];
      if (block.type === "single_choice" && typeof val === "string" && val) {
        counts[val] = (counts[val] ?? 0) + 1;
        total++;
      } else if (block.type === "multi_choice" && Array.isArray(val)) {
        for (const v of val as string[]) {
          counts[v] = (counts[v] ?? 0) + 1;
        }
        total++;
      }
    }
    mcqStats.push({
      blockId: block.id,
      label: block.label,
      type: block.type as "single_choice" | "multi_choice",
      options: block.options ?? [],
      counts,
      total,
    });
  }

  // Rating stats — pure JS, no LLM
  const ratingStats: RatingStat[] = [];
  for (const block of blocks) {
    if (block.type !== "rating") continue;
    const distribution: Record<string, number> = { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 };
    let sum = 0;
    let total = 0;
    for (const r of responses) {
      const val = Number(r.data[block.id]);
      if (val >= 1 && val <= 5) {
        distribution[String(val)] = (distribution[String(val)] ?? 0) + 1;
        sum += val;
        total++;
      }
    }
    ratingStats.push({
      blockId: block.id,
      label: block.label,
      distribution,
      average: total > 0 ? Math.round((sum / total) * 10) / 10 : 0,
      total,
    });
  }

  // Sentiment counts from insights table (already computed by per-response worker)
  const sentimentCounts: SentimentCounts = { positive: 0, neutral: 0, negative: 0 };
  for (const ins of insights) {
    const s = ins.sentiment as keyof SentimentCounts;
    if (s in sentimentCounts) sentimentCounts[s]++;
  }

  const positiveRate =
    totalResponses > 0
      ? Math.round((sentimentCounts.positive / totalResponses) * 100)
      : 0;

  return { totalResponses, mcqStats, ratingStats, sentimentCounts, positiveRate };
}
