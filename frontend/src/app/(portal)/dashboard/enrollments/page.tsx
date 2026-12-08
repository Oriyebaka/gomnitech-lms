"use client";

import Image from "next/image";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, GraduationCap, XCircle, type LucideIcon } from "lucide-react";
import { listMyEnrollments, type EnrollmentStatus } from "@/lib/api/enrollments";
import { LEVEL_LABEL, formatStartDate } from "@/lib/training-level";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { mediaSrc } from "@/lib/media";

const STATUS_META: Record<EnrollmentStatus, { label: string; className: string; icon: LucideIcon }> = {
  ACTIVE: { label: "Active", className: "bg-emerald-50 text-emerald-700 ring-emerald-200", icon: CheckCircle2 },
  COMPLETED: { label: "Completed", className: "bg-sky-50 text-sky-700 ring-sky-200", icon: GraduationCap },
  WITHDRAWN: { label: "Withdrawn", className: "bg-slate-100 text-slate-700 ring-slate-200", icon: XCircle },
};

export default function EnrollmentsPage() {
  const { data, isLoading, isError } = useQuery({ queryKey: ["enrollments", "mine"], queryFn: listMyEnrollments });
  const enrollments = data?.enrollments ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">My enrollments</h2>
        <p className="mt-1 text-sm text-muted-foreground">Trainings you&apos;ve been placed into after acceptance.</p>
      </div>

      {isLoading && (
        <div className="space-y-4">
          {[0, 1].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-3xl border border-border/70 bg-card shadow-[0_1px_2px_rgb(11_17_36/0.04),0_12px_32px_-24px_rgb(11_17_36/0.25)]" />
          ))}
        </div>
      )}

      {isError && <p className="text-sm text-destructive">Couldn&apos;t load your enrollments. Please refresh.</p>}

      {!isLoading && !isError && enrollments.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
          <GraduationCap className="mx-auto h-12 w-12 text-muted-foreground/40" />
          <h3 className="mt-4 font-bold text-foreground">No enrollments yet</h3>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
            Once an application is accepted, the training appears here.
          </p>
          <Button asChild className="mt-6 rounded-full">
            <Link href="/dashboard/applications">View my applications</Link>
          </Button>
        </div>
      )}

      <ul className="space-y-4">
        {enrollments.map((e) => {
          const meta = STATUS_META[e.status];
          return (
            <li key={e.id} className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-[0_1px_2px_rgb(11_17_36/0.04),0_12px_32px_-24px_rgb(11_17_36/0.25)]">
              <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
                <div className="relative h-24 w-full flex-shrink-0 overflow-hidden rounded-xl bg-muted sm:h-16 sm:w-24">
                  {e.training.coverImage && (
                    <Image
                      src={mediaSrc(e.training.coverImage)}
                      alt=""
                      fill
                      sizes="(max-width: 640px) 100vw, 96px"
                      className="object-cover"
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        href={`/trainings/${e.training.slug}`}
                        className="font-bold text-foreground hover:text-primary"
                      >
                        {e.training.title}
                      </Link>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Enrolled {formatStartDate(e.enrolledAt)} · {LEVEL_LABEL[e.training.level]}
                        {e.training.startDate && ` · Starts ${formatStartDate(e.training.startDate)}`}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset",
                        meta.className
                      )}
                    >
                      <meta.icon className="h-3.5 w-3.5" />
                      {meta.label}
                    </span>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
