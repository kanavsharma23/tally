import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { inngest } from "@/inngest/client";

const STALE_THRESHOLD = 5;

async function assertOwner(formId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: form } = await supabase
    .from("forms").select("owner_id").eq("id", formId).single();
  if (!form || form.owner_id !== user.id) return null;
  return user;
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ formId: string }> },
) {
  const { formId } = await params;
  const user = await assertOwner(formId);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = createAdminClient();

  const { data: agg } = await admin
    .from("aggregates")
    .select("summary, theme_counts, generated_at")
    .eq("form_id", formId)
    .maybeSingle();

  const { count: totalResponses } = await admin
    .from("responses")
    .select("*", { count: "exact", head: true })
    .eq("form_id", formId);

  let newResponsesSinceGeneration = 0;
  if (agg?.generated_at) {
    const { count } = await admin
      .from("responses")
      .select("*", { count: "exact", head: true })
      .eq("form_id", formId)
      .gt("created_at", agg.generated_at);
    newResponsesSinceGeneration = count ?? 0;
  }

  return NextResponse.json({
    aggregate: agg ?? null,
    totalResponses: totalResponses ?? 0,
    newResponsesSinceGeneration,
    isStale: newResponsesSinceGeneration >= STALE_THRESHOLD,
  });
}

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ formId: string }> },
) {
  const { formId } = await params;
  const user = await assertOwner(formId);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await inngest.send({ name: "aggregate.requested", data: { form_id: formId } });
  return NextResponse.json({ triggered: true });
}
