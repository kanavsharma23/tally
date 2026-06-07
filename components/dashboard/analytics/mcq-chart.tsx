"use client";

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell,
} from "recharts";
import type { MCQStat, RatingStat } from "@/lib/analytics";

const CHART_COLORS = [
  "var(--chart-1)", "var(--chart-2)", "var(--chart-3)",
  "var(--chart-4)", "var(--chart-5)",
];

const axisStyle = {
  fontSize: 12,
  fontFamily: "var(--font-mono)",
  fill: "var(--muted-foreground)",
} as const;

const tooltipStyle = {
  background: "var(--card)",
  border: "1px solid var(--border)",
  borderRadius: 8,
  fontSize: 13,
} as const;

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
      <p className="mb-4 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
        {title}
      </p>
      {children}
    </div>
  );
}

interface McqEntry { name: string; fullName: string; count: number; pct: number }

function McqTooltip({ active, payload }: { active?: boolean; payload?: Array<{ payload: McqEntry }> }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div style={tooltipStyle} className="px-3 py-2">
      <p className="font-medium">{d.fullName}</p>
      <p className="text-muted-foreground">{d.count} responses ({d.pct}%)</p>
    </div>
  );
}

export function McqBarChart({ stat }: { stat: MCQStat }) {
  const data: McqEntry[] = stat.options.map((opt) => ({
    name: opt.length > 18 ? opt.slice(0, 16) + "…" : opt,
    fullName: opt,
    count: stat.counts[opt] ?? 0,
    pct: stat.total > 0 ? Math.round(((stat.counts[opt] ?? 0) / stat.total) * 100) : 0,
  }));

  return (
    <ChartCard title={stat.label}>
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={data} margin={{ top: 4, right: 8, bottom: 4, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
          <XAxis dataKey="name" tick={axisStyle} axisLine={false} tickLine={false} />
          <YAxis tick={axisStyle} axisLine={false} tickLine={false} allowDecimals={false} />
          <Tooltip content={<McqTooltip />} />
          <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={56}>
            {data.map((_, i) => (
              <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <p className="mt-2 font-mono text-[11px] text-muted-foreground">{stat.total} answered</p>
    </ChartCard>
  );
}

export function RatingBarChart({ stat }: { stat: RatingStat }) {
  const data = [1, 2, 3, 4, 5].map((v) => ({
    name: String(v),
    count: stat.distribution[String(v)] ?? 0,
  }));

  return (
    <ChartCard title={`${stat.label} — avg ${stat.average}`}>
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={data} margin={{ top: 4, right: 8, bottom: 4, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
          <XAxis dataKey="name" tick={axisStyle} axisLine={false} tickLine={false} />
          <YAxis tick={axisStyle} axisLine={false} tickLine={false} allowDecimals={false} />
          <Tooltip contentStyle={tooltipStyle} />
          <Bar dataKey="count" fill="var(--chart-1)" radius={[4, 4, 0, 0]} maxBarSize={56} />
        </BarChart>
      </ResponsiveContainer>
      <p className="mt-2 font-mono text-[11px] text-muted-foreground">
        {stat.total} answered · avg {stat.average} / 5
      </p>
    </ChartCard>
  );
}
