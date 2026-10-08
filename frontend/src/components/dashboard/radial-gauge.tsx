"use client";

import { PolarAngleAxis, RadialBar, RadialBarChart, ResponsiveContainer } from "recharts";
import { cn } from "@/lib/utils";

interface RadialGaugeProps {
  /** 0–100. */
  value: number;
  label: string;
  /** Shown under the percentage, e.g. "17 of 22 passed". */
  caption?: string;
  tone?: "light" | "dark";
  className?: string;
}

/**
 * Single-value radial gauge. One series, so no legend — the label names it
 * (dataviz: a legend box is only earned at 2+ series).
 */
export function RadialGauge({ value, label, caption, tone = "dark", className }: RadialGaugeProps) {
  const dark = tone === "dark";
  const data = [{ name: label, value: Math.max(0, Math.min(100, value)) }];

  return (
    <div className={cn("flex items-center gap-4", className)}>
      <div className="relative h-[104px] w-[104px] flex-shrink-0 sm:h-28 sm:w-28">
        <ResponsiveContainer width="100%" height="100%">
          <RadialBarChart
            data={data}
            innerRadius="72%"
            outerRadius="100%"
            startAngle={90}
            endAngle={-270}
            barSize={10}
          >
            <PolarAngleAxis type="number" domain={[0, 100]} tick={false} axisLine={false} />
            <RadialBar
              dataKey="value"
              cornerRadius={8}
              fill={dark ? "var(--secondary)" : "var(--primary)"}
              background={{ fill: dark ? "rgba(255,255,255,0.12)" : "var(--muted)" }}
              isAnimationActive={false}
            />
          </RadialBarChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className={cn("text-xl font-bold leading-none sm:text-2xl", dark ? "text-white" : "text-foreground")}>
            {Math.round(value)}
            <span className="text-xs font-semibold">%</span>
          </span>
        </div>
      </div>
      <div className="min-w-0">
        <p className={cn("text-sm font-semibold", dark ? "text-white" : "text-foreground")}>{label}</p>
        {caption && (
          <p className={cn("mt-1 text-xs", dark ? "text-white/60" : "text-muted-foreground")}>{caption}</p>
        )}
      </div>
    </div>
  );
}
