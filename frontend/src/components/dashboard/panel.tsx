import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The standard dashboard surface. Every panel on a dashboard page should use this
 * so radius, padding and elevation stay in one place rather than being retyped.
 */
export function Panel({
  className,
  padded = true,
  children,
}: {
  className?: string;
  /** Off for panels that hold a flush table or their own inner padding. */
  padded?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section
      className={cn(
        "overflow-hidden rounded-3xl border border-border/70 bg-card shadow-[0_1px_2px_rgb(11_17_36/0.04),0_12px_32px_-24px_rgb(11_17_36/0.25)]",
        padded && "p-5 sm:p-6",
        className
      )}
    >
      {children}
    </section>
  );
}

export function PanelHeader({
  icon: Icon,
  title,
  action,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-5 flex flex-wrap items-center justify-between gap-x-3 gap-y-2", className)}>
      <div className="flex min-w-0 items-center gap-2">
        {Icon && (
          <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Icon className="h-[15px] w-[15px]" />
          </span>
        )}
        {/* Wraps rather than truncates — a clipped panel title reads as a bug. */}
        <h3 className="text-[15px] font-bold leading-tight tracking-tight text-foreground">{title}</h3>
      </div>
      {action && <div className="flex-shrink-0">{action}</div>}
    </div>
  );
}
