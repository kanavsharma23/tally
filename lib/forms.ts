import { createClient } from "@/lib/supabase/server";
import type { FormSummary } from "@/types/database";

export async function listForms(): Promise<FormSummary[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("forms")
    .select("id, title, status, created_at")
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as FormSummary[];
}

export async function createForm(title: string): Promise<{ id: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const { data, error } = await supabase
    .from("forms")
    .insert({
      owner_id: user.id,
      title,
      schema: { title, blocks: [] },
      analysis_schema: {},
    })
    .select("id")
    .single();

  if (error) throw new Error(error.message);
  return data as { id: string };
}

export async function getForm(id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("forms")
    .select("*")
    .eq("id", id)
    .single();

  if (error) throw new Error(error.message);
  return data;
}
