import { z } from "zod";
import type { BlockType } from "@/types/database";

interface BlockDef {
  id: string;
  type: BlockType;
  label: string;
  required: boolean;
  options?: string[];
}

/** Build a per-form submission schema from its block definitions. */
export function buildSubmissionSchema(blocks: BlockDef[]) {
  const shape: Record<string, z.ZodTypeAny> = {};

  for (const block of blocks) {
    let field: z.ZodTypeAny;

    switch (block.type) {
      case "short_text":
        field = z.string().max(1000);
        break;
      case "long_text":
        field = z.string().max(10000);
        break;
      case "email":
        field = z.string().email("Enter a valid email address");
        break;
      case "number":
        field = z.coerce.number();
        break;
      case "rating":
        field = z.coerce.number().int().min(1).max(5);
        break;
      case "date":
        field = z.string().min(1);
        break;
      case "single_choice":
        field = block.options?.length
          ? z.enum(block.options as [string, ...string[]])
          : z.string();
        break;
      case "multi_choice":
        field = z.array(z.string()).min(block.required ? 1 : 0);
        break;
      default:
        field = z.unknown();
    }

    if (!block.required) {
      // Allow empty string or undefined for optional text fields
      if (
        block.type === "short_text" ||
        block.type === "long_text" ||
        block.type === "email" ||
        block.type === "date"
      ) {
        field = z
          .string()
          .optional()
          .transform((v) => v ?? "");
      } else {
        field = field.optional();
      }
    } else if (
      block.type === "short_text" ||
      block.type === "long_text" ||
      block.type === "date"
    ) {
      field = (field as z.ZodString).min(1, `${block.label} is required`);
    }

    shape[block.id] = field;
  }

  return z.object(shape);
}

/** Shape of the body sent to POST /api/responses */
export const submissionRequestSchema = z.object({
  formId: z.string().uuid(),
  answers: z.record(z.string(), z.unknown()),
});
