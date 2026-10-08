"use client";

import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Training } from "@/lib/api/trainings";
import { useMediaQuery } from "@/lib/use-media-query";

const PRIMARY = "var(--primary)";
const MUTED_INK = "var(--muted-foreground)";
const GRID = "var(--border)";

interface Row {
  title: string;
  seats: number;
}

function ChartTooltip({ active, payload }: { active?: boolean; payload?: { payload: Row }[] }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="rounded-xl border border-border bg-card px-3 py-2 text-xs shadow-lg">
      <p className="font-semibold text-foreground">{row.title}</p>
      <p className="mt-0.5 text-muted-foreground">
        <span className="font-semibold text-foreground">{row.seats}</span> seats
      </p>
    </div>
  );
}

export function SeatsChart({ trainings }: { trainings: Training[] }) {
  const wide = useMediaQuery("(min-width: 640px)");
  // Capacity is optional on Training — a row with none set isn't "0 seats", it's
  // untracked, and plotting it as a zero-width bar just adds noise to the chart.
  const rows: Row[] = trainings
    .filter((t) => t.capacity != null)
    .map((t) => ({ title: t.title, seats: t.capacity! }));
  const labelWidth = wide ? 150 : 104;
  // Kept short enough to stay on one line at the width above — a wrapped axis
  // label collides with the bar next to it.
  const maxChars = wide ? 18 : 13;

  if (rows.length === 0) {
    return <p className="py-10 text-center text-sm text-muted-foreground">No trainings have a capacity set yet.</p>;
  }

  return (
    <div>
      <div style={{ height: Math.max(160, rows.length * 56) }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 36, bottom: 4, left: 0 }} barCategoryGap={14}>
            <CartesianGrid horizontal={false} stroke={GRID} strokeDasharray="3 3" />
            <XAxis type="number" tick={{ fill: MUTED_INK, fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
            <YAxis
              type="category"
              dataKey="title"
              width={labelWidth}
              axisLine={false}
              tickLine={false}
              tick={{ fill: MUTED_INK, fontSize: 12 }}
              tickFormatter={(v: string) => (v.length > maxChars ? `${v.slice(0, maxChars - 1)}…` : v)}
            />
            <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--muted)" }} />
            <Bar dataKey="seats" fill={PRIMARY} radius={[0, 4, 4, 0]} maxBarSize={22} isAnimationActive={false}>
              <LabelList dataKey="seats" position="right" fill="var(--foreground)" fontSize={12} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-muted-foreground hover:text-foreground">View as table</summary>
        <table className="mt-3 w-full text-left">
          <thead>
            <tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
              <th className="py-2 font-semibold">Training</th>
              <th className="py-2 text-right font-semibold">Seats</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.title} className="border-b border-border last:border-0">
                <td className="py-2 text-foreground">{r.title}</td>
                <td className="py-2 text-right font-medium text-foreground">{r.seats}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
