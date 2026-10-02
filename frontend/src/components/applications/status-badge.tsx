import { CheckCircle2, CircleDashed, ClipboardCheck, Clock, Hourglass, XCircle, type LucideIcon } from "lucide-react";
import type { ApplicationStatus } from "@/lib/api/applications";
import { cn } from "@/lib/utils";

export const STATUS_META: Record<ApplicationStatus, { label: string; className: string; icon: LucideIcon }> = {
  PENDING: { label: "Pending review", className: "bg-slate-100 text-slate-700 ring-slate-200", icon: Clock },
  ASSESSMENT_PENDING: {
    label: "Assessment pending",
    className: "bg-sky-50 text-sky-700 ring-sky-200",
    icon: CircleDashed,
  },
  ASSESSED: { label: "Assessed", className: "bg-violet-50 text-violet-700 ring-violet-200", icon: ClipboardCheck },
  ACCEPTED: { label: "Accepted", className: "bg-emerald-50 text-emerald-700 ring-emerald-200", icon: CheckCircle2 },
  REJECTED: { label: "Not accepted", className: "bg-rose-50 text-rose-700 ring-rose-200", icon: XCircle },
  WAITLISTED: { label: "Waitlisted", className: "bg-amber-50 text-amber-800 ring-amber-200", icon: Hourglass },
};

/** Always icon + label, never colour alone. */
export function StatusBadge({ status, className }: { status: ApplicationStatus; className?: string }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset",
        meta.className,
        className
      )}
    >
      <meta.icon className="h-3.5 w-3.5" />
      {meta.label}
    </span>
  );
}
