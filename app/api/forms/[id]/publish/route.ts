import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // Verify ownership
    const { data: form, error: formErr } = await supabase
      .from("forms")
      .select("id, schema, owner_id")
      .eq("id", id)
      .eq("owner_id", user.id)
      .single();

    if (formErr || !form)
      return NextResponse.json({ error: "Form not found" }, { status: 404 });

    const admin = createAdminClient();

    // Find next version number
    const { data: versions } = await admin
      .from("form_versions")
      .select("version")
      .eq("form_id", id)
      .order("version", { ascending: false })
      .limit(1);

    const nextVersion = versions && versions.length > 0 ? versions[0].version + 1 : 1;

    // Snapshot schema into form_versions
    const { error: versionErr } = await admin.from("form_versions").insert({
      form_id: id,
      version: nextVersion,
      schema: form.schema,
    });

    if (versionErr)
      return NextResponse.json({ error: versionErr.message }, { status: 500 });

    // Flip status to published
    const { error: updateErr } = await admin
      .from("forms")
      .update({ status: "published" })
      .eq("id", id);

    if (updateErr)
      return NextResponse.json({ error: updateErr.message }, { status: 500 });

    return NextResponse.json({ version: nextVersion, publicUrl: `/f/${id}` });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 },
    );
  }
}
