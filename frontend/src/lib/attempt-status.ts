import { CheckCircle2, Clock, XCircle, type LucideIcon } from "lucide-react";
import type { AttemptStatus } from "@/lib/api/attempts";

export const ATTEMPT_STATUS_META: Record<AttemptStatus, { label: string; className: string; icon: LucideIcon }> = {
  IN_PROGRESS: { label: "In progress", className: "bg-sky-50 text-sky-700 ring-sky-200", icon: Clock },
  SUBMITTED: { label: "Submitted", className: "bg-emerald-50 text-emerald-700 ring-emerald-200", icon: CheckCircle2 },
  EXPIRED: { label: "Time expired", className: "bg-rose-50 text-rose-700 ring-rose-200", icon: XCircle },
};

export function formatDateTime(value: string | null) {
  if (!value) return null;
  return new Date(value).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
