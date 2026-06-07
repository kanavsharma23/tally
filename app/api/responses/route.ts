import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";
import { submissionRequestSchema, buildSubmissionSchema } from "@/lib/schema";
import type { BlockType } from "@/types/database";
import { inngest } from "@/inngest/client";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    }

    const parsed = submissionRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid submission", issues: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const { formId, answers } = parsed.data;
    const admin = createAdminClient();

    // Load the published form
    const { data: form, error: formErr } = await admin
      .from("forms")
      .select("id, schema, status")
      .eq("id", formId)
      .eq("status", "published")
      .single();

    if (formErr || !form) {
      return NextResponse.json(
        { error: "Form not found or not published" },
        { status: 404 },
      );
    }

    const schema = form.schema as { blocks?: Array<{ id: string; type: string; label: string; required: boolean; options?: string[] }> };
    const blocks = schema.blocks ?? [];

    // Guard against empty / garbage submissions
    if (Object.keys(answers).length === 0 && blocks.some((b) => b.required)) {
      return NextResponse.json(
        { error: "Submission cannot be empty" },
        { status: 400 },
      );
    }

    // Validate answers against form schema
    const submissionSchema = buildSubmissionSchema(
      blocks.map((b) => ({ ...b, type: b.type as BlockType })),
    );
    const validation = submissionSchema.safeParse(answers);
    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation failed", issues: validation.error.flatten().fieldErrors },
        { status: 422 },
      );
    }

    // Get the latest form_version
    const { data: versions } = await admin
      .from("form_versions")
      .select("version")
      .eq("form_id", formId)
      .order("version", { ascending: false })
      .limit(1);

    const formVersion = versions && versions.length > 0 ? versions[0].version : 1;

    // Insert response — service-role bypasses RLS
    const { data: response, error: insertErr } = await admin
      .from("responses")
      .insert({
        form_id: formId,
        form_version: formVersion,
        data: validation.data,
      })
      .select("id")
      .single();

    if (insertErr) {
      return NextResponse.json({ error: insertErr.message }, { status: 500 });
    }

    // Fire-and-forget: background worker handles all slow/LLM work independently
    void inngest
      .send({
        name: "response.created",
        data: {
          response_id: response.id,
          form_id: formId,
          form_version: formVersion,
        },
      })
      .catch((err) => console.error("[inngest] send failed:", err));

    return NextResponse.json({ id: response.id }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 },
    );
  }
}
