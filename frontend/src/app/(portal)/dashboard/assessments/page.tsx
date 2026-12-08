"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, ClipboardCheck, Clock } from "lucide-react";
import { listMyApplications, type Application } from "@/lib/api/applications";
import { startAttempt } from "@/lib/api/attempts";
import { ApiError } from "@/lib/api/client";
import { LEVEL_LABEL, formatStartDate } from "@/lib/training-level";
import { StatusBadge } from "@/components/applications/status-badge";
import { Button } from "@/components/ui/button";
import { mediaSrc } from "@/lib/media";

function ActionCell({ application }: { application: Application }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const startMutation = useMutation({
    mutationFn: () => startAttempt(application.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["applications"] });
      router.push(`/dashboard/assessments/${application.id}`);
    },
    onError: (err) => {
      setError(
        err instanceof ApiError && err.code === "NO_ASSESSMENT"
          ? "No assessment is available for this training yet."
          : err instanceof ApiError
            ? err.message
            : "Something went wrong. Please try again."
      );
    },
  });

  const attempt = application.attempts[0];

  if (application.status === "ASSESSMENT_PENDING") {
    return (
      <Button asChild size="sm" className="rounded-full">
        <Link href={`/dashboard/assessments/${application.id}`}>Continue assessment</Link>
      </Button>
    );
  }

  if (attempt && attempt.status !== "IN_PROGRESS") {
    return (
      <Button asChild size="sm" variant="outline" className="rounded-full">
        <Link href={`/dashboard/assessments/${application.id}`}>View result</Link>
      </Button>
    );
  }

  if (application.status === "PENDING") {
    return (
      <div className="flex flex-col items-start gap-1.5 sm:items-end">
        <Button size="sm" className="rounded-full" disabled={startMutation.isPending} onClick={() => startMutation.mutate()}>
          <Clock className="h-4 w-4" />
          {startMutation.isPending ? "Starting…" : "Start timed assessment"}
        </Button>
        {error && (
          <p className="flex items-center gap-1 text-xs text-destructive">
            <AlertCircle className="h-3.5 w-3.5" />
            {error}
          </p>
        )}
      </div>
    );
  }

  return null;
}

export default function StudentAssessmentsPage() {
  const { data, isLoading, isError } = useQuery({ queryKey: ["applications", "mine"], queryFn: listMyApplications });
  const applications = data?.applications ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Assessments</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Each application may have a timed entrance assessment. Once you start, the clock can&apos;t be paused.
        </p>
      </div>

      {isLoading && (
        <div className="space-y-3">
          {[0, 1].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-3xl border border-border/70 bg-card shadow-[0_1px_2px_rgb(11_17_36/0.04),0_12px_32px_-24px_rgb(11_17_36/0.25)]" />
          ))}
        </div>
      )}

      {isError && <p className="text-sm text-destructive">Couldn&apos;t load your applications. Please refresh.</p>}

      {!isLoading && !isError && applications.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
          <ClipboardCheck className="mx-auto h-12 w-12 text-muted-foreground/40" />
          <h3 className="mt-4 font-bold text-foreground">No applications yet</h3>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
            Apply to a training first — an assessment opens up once you do.
          </p>
          <Button asChild className="mt-6 rounded-full">
            <Link href="/trainings">Browse trainings</Link>
          </Button>
        </div>
      )}

      <ul className="space-y-4">
        {applications.map((a) => (
          <li key={a.id} className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-[0_1px_2px_rgb(11_17_36/0.04),0_12px_32px_-24px_rgb(11_17_36/0.25)] p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <div className="relative h-16 w-24 flex-shrink-0 overflow-hidden rounded-xl bg-muted">
                  {a.training.coverImage && (
                    <Image src={mediaSrc(a.training.coverImage)} alt="" fill sizes="96px" className="object-cover" />
                  )}
                </div>
                <div>
                  <p className="font-bold text-foreground">{a.training.title}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <StatusBadge status={a.status} />
                    <span>Level: {LEVEL_LABEL[a.levelSelected]}</span>
                    {a.attempts[0]?.submittedAt && <span>Submitted {formatStartDate(a.attempts[0].submittedAt)}</span>}
                  </div>
                </div>
              </div>
              <ActionCell application={a} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
