import { z } from "zod";

export const formStatusSchema = z.enum(["draft", "published"]);
export type FormStatus = z.infer<typeof formStatusSchema>;

export const blockTypeSchema = z.enum([
  "short_text",
  "long_text",
  "single_choice",
  "multi_choice",
  "rating",
  "number",
  "email",
  "date",
  "file",
]);
export type BlockType = z.infer<typeof blockTypeSchema>;

export const blockSchema = z.object({
  id: z.string(),
  type: blockTypeSchema,
  label: z.string(),
  required: z.boolean().default(false),
  options: z.array(z.string()).optional(),
  analysis: z.object({ extract: z.array(z.string()) }).optional(),
});

export const formContentSchema = z.object({
  title: z.string(),
  blocks: z.array(blockSchema),
});

export const formSchema = z.object({
  id: z.string().uuid(),
  owner_id: z.string().uuid(),
  title: z.string(),
  schema: formContentSchema,
  analysis_schema: z.record(z.string(), z.unknown()),
  status: formStatusSchema,
  created_at: z.string(),
});
export type Form = z.infer<typeof formSchema>;

export const formSummarySchema = formSchema.pick({
  id: true,
  title: true,
  status: true,
  created_at: true,
});
export type FormSummary = z.infer<typeof formSummarySchema>;

export const createFormInput = z.object({
  title: z.string().min(1).max(200).default("Untitled form"),
});
export type CreateFormInput = z.infer<typeof createFormInput>;
