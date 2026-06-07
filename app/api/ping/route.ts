import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// Always run at request time — this touches the database, never prerender it.
export const dynamic = "force-dynamic";

/**
 * Phase 0 connectivity check: writes one row to a temporary `ping` table and
 * reads the latest rows back, confirming Supabase is reachable end to end.
 *
 * Returns `configured: false` (HTTP 200) until the Supabase env vars are set,
 * so the build and the rest of the app are never blocked on it.
 *
 * Requires a `ping` table — create it once in the Supabase SQL editor:
 *   create table if not exists public.ping (
 *     id uuid primary key default gen_random_uuid(),
 *     note text,
 *     created_at timestamptz not null default now()
 *   );
 */
export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    return NextResponse.json({
      ok: false,
      configured: false,
      message:
        "Supabase not configured. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local, then create the `ping` table (see README).",
    });
  }

  try {
    // Service-role client: server-only, bypasses RLS for this connectivity test.
    const supabase = createClient(url, serviceKey, {
      auth: { persistSession: false },
    });

    const note = `ping @ ${new Date().toISOString()}`;

    const { data: inserted, error: insertError } = await supabase
      .from("ping")
      .insert({ note })
      .select()
      .single();
    if (insertError) throw insertError;

    const { data: recent, error: readError } = await supabase
      .from("ping")
      .select("id, note, created_at")
      .order("created_at", { ascending: false })
      .limit(5);
    if (readError) throw readError;

    return NextResponse.json({ ok: true, configured: true, inserted, recent });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        configured: true,
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    );
  }
}
