import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type StatTint = "indigo" | "teal" | "violet" | "coral" | "ink" | "plain";

interface StatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  icon: LucideIcon;
  tint?: StatTint;
  /** Small pill in the top-right — a delta, a share, or a qualifier. */
  badge?: string;
  /** Optional visual that sits under the value (progress dashes, a mini chart). */
  children?: React.ReactNode;
  className?: string;
}

const TINT: Record<StatTint, { card: string; chip: string; label: string; value: string; badge: string }> = {
  indigo: {
    card: "bg-tint-indigo",
    chip: "bg-on-indigo/10 text-on-indigo",
    label: "text-on-indigo/70",
    value: "text-on-indigo",
    badge: "bg-on-indigo/10 text-on-indigo",
  },
  teal: {
    card: "bg-tint-teal",
    chip: "bg-on-teal/10 text-on-teal",
    label: "text-on-teal/70",
    value: "text-on-teal",
    badge: "bg-on-teal/10 text-on-teal",
  },
  violet: {
    card: "bg-tint-violet",
    chip: "bg-on-violet/10 text-on-violet",
    label: "text-on-violet/70",
    value: "text-on-violet",
    badge: "bg-on-violet/10 text-on-violet",
  },
  coral: {
    card: "bg-tint-coral",
    chip: "bg-on-coral/10 text-on-coral",
    label: "text-on-coral/70",
    value: "text-on-coral",
    badge: "bg-on-coral/10 text-on-coral",
  },
  ink: {
    card: "bg-ink",
    chip: "bg-white/10 text-white",
    label: "text-white/60",
    value: "text-white",
    badge: "bg-white/10 text-white",
  },
  plain: {
    card: "bg-card border border-border",
    chip: "bg-primary/10 text-primary",
    label: "text-muted-foreground",
    value: "text-foreground",
    badge: "bg-muted text-muted-foreground",
  },
};

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tint = "indigo",
  badge,
  children,
  className,
}: StatCardProps) {
  const t = TINT[tint];
  return (
    <div
      className={cn(
        "flex flex-col rounded-3xl p-4 transition-transform duration-200 hover:-translate-y-0.5 sm:p-5",
        t.card,
        className
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className={cn("flex h-9 w-9 items-center justify-center rounded-2xl sm:h-10 sm:w-10", t.chip)}>
          <Icon className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
        </span>
        {badge && (
          <span className={cn("rounded-full px-2 py-1 text-[10px] font-semibold sm:text-[11px]", t.badge)}>
            {badge}
          </span>
        )}
      </div>

      <p className={cn("mt-4 text-[11px] font-medium leading-tight sm:text-xs", t.label)}>{label}</p>
      <p className={cn("mt-1 truncate text-[26px] font-bold leading-none tracking-tight sm:text-3xl", t.value)}>
        {value}
      </p>
      {hint && <p className={cn("mt-2 text-[10px] leading-tight sm:text-[11px]", t.label)}>{hint}</p>}
      {children && <div className="mt-auto pt-3">{children}</div>}
    </div>
  );
}

/** Segmented progress dashes — the streak-style readout from the reference layouts. */
export function ProgressDashes({ filled, total, tint }: { filled: number; total: number; tint: StatTint }) {
  const on = tint === "ink" ? "bg-white" : "bg-current";
  return (
    <div className="flex gap-1" aria-hidden>
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          className={cn("h-1 flex-1 rounded-full", i < filled ? on : "opacity-25", i < filled ? "" : on)}
        />
      ))}
    </div>
  );
}
