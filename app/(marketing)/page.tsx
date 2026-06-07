import Link from "next/link";
import {
  ArrowRight,
  ChartColumnBig,
  MessagesSquare,
  Sparkles,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";

const features = [
  {
    icon: Sparkles,
    title: "Per-response structuring",
    body: "Every free-text answer is read by an agent and returned as structured fields — not left as raw text.",
  },
  {
    icon: ChartColumnBig,
    title: "Aggregate themes",
    body: "Ranked themes, sentiment, outliers and cross-segmentation — computed once, then cached.",
  },
  {
    icon: MessagesSquare,
    title: "Chat with responses",
    body: "Ask “what about pricing?” and get a grounded, cited answer drawn from the responses themselves.",
  },
];

export default function MarketingHome() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-2.5">
          <span className="grid size-7 place-items-center rounded-md bg-primary font-display text-base leading-none text-primary-foreground">
            F
          </span>
          <span className="font-display text-lg font-medium tracking-tight">
            FormFlow
          </span>
        </div>
        <nav className="flex items-center gap-1">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/auth/sign-in">Sign in</Link>
          </Button>
          <ThemeToggle />
        </nav>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-6 py-16 sm:py-24">
        <p
          className="ff-rise font-mono text-xs uppercase tracking-[0.22em] text-muted-foreground"
          style={{ animationDelay: "0ms" }}
        >
          FormFlow · v0.1 — scaffold
        </p>

        <h1
          className="ff-rise mt-5 max-w-3xl font-display text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl"
          style={{ animationDelay: "60ms" }}
        >
          Send a form. Get back an{" "}
          <span className="italic text-primary">analyst</span>, not a
          spreadsheet.
        </h1>

        <p
          className="ff-rise mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground"
          style={{ animationDelay: "120ms" }}
        >
          A Notion-style builder is just the input. The product is the output —
          agents read every response and return structured insight, ranked
          themes, and answers you can cite.
        </p>

        <div
          className="ff-rise mt-9 flex flex-wrap items-center gap-3"
          style={{ animationDelay: "180ms" }}
        >
          <Button size="lg" asChild>
            <Link href="/auth/sign-up">
              Get started <ArrowRight />
            </Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link href="/auth/sign-in">Sign in</Link>
          </Button>
        </div>

        <div
          className="ff-rise mt-20 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-3"
          style={{ animationDelay: "240ms" }}
        >
          {features.map(({ icon: Icon, title, body }) => (
            <div key={title} className="bg-card p-6">
              <Icon className="size-5 text-primary" strokeWidth={1.5} />
              <h2 className="mt-4 font-display text-lg font-medium tracking-tight">
                {title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {body}
              </p>
            </div>
          ))}
        </div>
      </main>

      <footer className="mx-auto w-full max-w-5xl px-6 py-8">
        <p className="text-sm text-faint">
          <span className="font-mono tabular-nums">0</span> responses analyzed —
          let&apos;s change that. Powered by FormFlow.
        </p>
      </footer>
    </div>
  );
}
