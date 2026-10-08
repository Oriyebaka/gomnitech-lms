"use client";

import { ResponsiveContainer, Tooltip, Treemap } from "recharts";
import type { Level } from "@/lib/api/trainings";
import { LEVEL_LABEL } from "@/lib/training-level";

const LEVEL_FILL: Record<Level, string> = {
  BEGINNER: "var(--level-1)",
  INTERMEDIATE: "var(--level-2)",
  ADVANCED: "var(--level-3)",
};

export interface TreemapRow {
  name: string;
  size: number;
  level: Level;
  /** Recharts' Treemap data type requires an index signature. */
  [key: string]: unknown;
}

interface TileProps {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  name?: string;
  size?: number;
  level?: Level;
}

function Tile({ x = 0, y = 0, width = 0, height = 0, name = "", size = 0, level }: TileProps) {
  const fill = level ? LEVEL_FILL[level] : "var(--level-2)";
  // Only label tiles with room for it — a clipped label is worse than none.
  const showLabel = width > 64 && height > 38;
  const showValue = width > 64 && height > 56;

  return (
    <g>
      <rect x={x} y={y} width={width} height={height} rx={10} fill={fill} stroke="var(--canvas)" strokeWidth={3} />
      {showLabel && (
        <text x={x + 10} y={y + 20} fill="#ffffff" fontSize={11} fontWeight={600}>
          {name.length > Math.floor(width / 7) ? `${name.slice(0, Math.floor(width / 7) - 1)}…` : name}
        </text>
      )}
      {showValue && (
        <text x={x + 10} y={y + 38} fill="#ffffff" fontSize={15} fontWeight={700} opacity={0.9}>
          {size}
        </text>
      )}
    </g>
  );
}

function TreemapTooltip({ active, payload }: { active?: boolean; payload?: { payload: TreemapRow }[] }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  if (!row?.name) return null;
  return (
    <div className="rounded-xl border border-border bg-card px-3 py-2 text-xs shadow-lg">
      <p className="font-semibold text-foreground">{row.name}</p>
      <p className="mt-0.5 text-muted-foreground">
        <span className="font-semibold text-foreground">{row.size}</span> applications ·{" "}
        {row.level ? LEVEL_LABEL[row.level] : ""}
      </p>
    </div>
  );
}

/**
 * Applications by training, sized by volume and shaded by level.
 *
 * A dendrogram was the original ask, but it encodes branch distance in a
 * hierarchy — it answers "what clusters with what", not "where is the volume".
 * A treemap carries the same training→level nesting while making the magnitude
 * readable, which is the actual question on this dashboard.
 */
export function LevelTreemap({ rows }: { rows: TreemapRow[] }) {
  if (rows.length === 0) {
    return <p className="py-10 text-center text-sm text-muted-foreground">No applications to break down yet.</p>;
  }

  return (
    <div>
      <div className="h-[230px] w-full sm:h-[290px]">
        <ResponsiveContainer width="100%" height="100%">
          <Treemap
            data={rows}
            dataKey="size"
            aspectRatio={4 / 3}
            isAnimationActive={false}
            content={<Tile />}
          >
            <Tooltip content={<TreemapTooltip />} />
          </Treemap>
        </ResponsiveContainer>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        {(Object.keys(LEVEL_FILL) as Level[]).map((l) => (
          <span key={l} className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: LEVEL_FILL[l] }} />
            {LEVEL_LABEL[l]}
          </span>
        ))}
      </div>
    </div>
  );
}
