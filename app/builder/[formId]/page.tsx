import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { ThemeToggle } from "@/components/theme-toggle";
import { SignOutButton } from "@/components/dashboard/sign-out-button";
import { Button } from "@/components/ui/button";
import { ArrowLeft, BarChart2 } from "lucide-react";
import { EditorShell } from "@/components/editor/editor-shell";
import { PublishButton } from "@/components/editor/publish-button";

export default async function BuilderPage({
  params,
}: {
  params: Promise<{ formId: string }>;
}) {
  const { formId } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/sign-in");

  const { data: form } = await supabase
    .from("forms")
    .select("id, title, status, schema")
    .eq("id", formId)
    .single();

  if (!form) notFound();

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              asChild
              className="gap-1.5 text-muted-foreground"
            >
              <Link href="/dashboard">
                <ArrowLeft className="size-4" strokeWidth={1.5} />
                Dashboard
              </Link>
            </Button>
            <span className="select-none text-border">|</span>
            <span className="font-display text-sm font-medium tracking-tight">
              {form.title}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {form.status === "published" && (
              <Button
                variant="ghost"
                size="sm"
                asChild
                className="gap-1.5 text-muted-foreground"
              >
                <Link href={`/dashboard/forms/${formId}/responses`}>
                  <BarChart2 className="size-4" strokeWidth={1.5} />
                  Responses
                </Link>
              </Button>
            )}
            <PublishButton formId={formId} initialStatus={form.status} />
            <ThemeToggle />
            <SignOutButton />
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <EditorShell form={form} />
      </div>
    </div>
  );
}
