"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { AttemptStats } from "@/lib/api/attempts";

const PRIMARY = "var(--primary)";
const MUTED_INK = "var(--muted-foreground)";
const GRID = "var(--border)";

interface Row {
  range: string;
  count: number;
}

function ChartTooltip({ active, payload }: { active?: boolean; payload?: { payload: Row }[] }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="rounded-xl border border-border bg-card px-3 py-2 text-xs shadow-lg">
      <p className="font-semibold text-foreground">{row.range}%</p>
      <p className="text-muted-foreground">
        <span className="font-semibold text-foreground">{row.count}</span> attempt{row.count === 1 ? "" : "s"}
      </p>
    </div>
  );
}

export function DistributionChart({ distribution }: { distribution: AttemptStats["distribution"] }) {
  return (
    <div style={{ height: 240 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={distribution} margin={{ top: 8, right: 8, bottom: 0, left: -20 }} barCategoryGap={8}>
          <CartesianGrid vertical={false} stroke={GRID} strokeDasharray="3 3" />
          <XAxis
            dataKey="range"
            tick={{ fill: MUTED_INK, fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            interval={0}
            angle={-40}
            textAnchor="end"
            height={46}
          />
          <YAxis allowDecimals={false} tick={{ fill: MUTED_INK, fontSize: 11 }} axisLine={false} tickLine={false} />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--muted)" }} />
          <Bar dataKey="count" fill={PRIMARY} radius={[4, 4, 0, 0]} maxBarSize={36} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
