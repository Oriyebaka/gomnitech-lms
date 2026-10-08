"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { BarChart3, CheckCircle2, XCircle } from "lucide-react";
import { listMyApplications } from "@/lib/api/applications";
import { formatDateTime } from "@/lib/attempt-status";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function StudentResultsPage() {
  const { data, isLoading, isError } = useQuery({ queryKey: ["applications", "mine"], queryFn: listMyApplications });
  const results = (data?.applications ?? [])
    .map((a) => ({ application: a, attempt: a.attempts[0] }))
    .filter((r) => r.attempt && r.attempt.status !== "IN_PROGRESS");

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Results</h2>
        <p className="mt-1 text-sm text-muted-foreground">Your completed entrance assessments.</p>
      </div>

      {isLoading && <div className="h-40 animate-pulse rounded-3xl border border-border/70 bg-card shadow-[0_1px_2px_rgb(11_17_36/0.04),0_12px_32px_-24px_rgb(11_17_36/0.25)]" />}
      {isError && <p className="text-sm text-destructive">Couldn&apos;t load your results. Please refresh.</p>}

      {!isLoading && !isError && results.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
          <BarChart3 className="mx-auto h-12 w-12 text-muted-foreground/40" />
          <h3 className="mt-4 font-bold text-foreground">No results yet</h3>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
            Once you complete an entrance assessment, your score will show up here.
          </p>
          <Button asChild className="mt-6 rounded-full">
            <Link href="/dashboard/assessments">View assessments</Link>
          </Button>
        </div>
      )}

      <ul className="grid gap-4 sm:grid-cols-2">
        {results.map(({ application, attempt }) => (
          <li
            key={application.id}
            className={cn(
              "rounded-2xl border p-5",
              attempt!.passed ? "border-emerald-200 bg-emerald-50/50" : "border-rose-200 bg-rose-50/50"
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-bold text-foreground">{application.training.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {attempt!.submittedAt && formatDateTime(attempt!.submittedAt)}
                </p>
              </div>
              {attempt!.passed ? (
                <CheckCircle2 className="h-6 w-6 flex-shrink-0 text-emerald-600" />
              ) : (
                <XCircle className="h-6 w-6 flex-shrink-0 text-rose-600" />
              )}
            </div>
            <p className={cn("mt-3 text-3xl font-bold", attempt!.passed ? "text-emerald-700" : "text-rose-700")}>
              {Math.round(attempt!.percentage ?? 0)}%
            </p>
            <p className="text-sm text-muted-foreground">
              {attempt!.score} correct · {attempt!.passed ? "Passed" : "Did not pass"}
            </p>
            <Button asChild size="sm" variant="outline" className="mt-4 rounded-full">
              <Link href={`/dashboard/assessments/${application.id}`}>Review answers</Link>
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
