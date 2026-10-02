import type { Level } from "@/lib/api/trainings";

export const LEVEL_LABEL: Record<Level, string> = {
  BEGINNER: "Beginner",
  INTERMEDIATE: "Intermediate",
  ADVANCED: "Advanced",
};

export const LEVEL_BADGE: Record<Level, string> = {
  BEGINNER: "bg-emerald-500 text-white",
  INTERMEDIATE: "bg-amber-500 text-white",
  ADVANCED: "bg-rose-500 text-white",
};

export function formatStartDate(value: string | null, month: "short" | "long" = "short") {
  if (!value) return null;
  return new Date(value).toLocaleDateString("en-US", { month, day: "numeric", year: "numeric" });
}
