"use client";

import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, FileText, MessageSquareText } from "lucide-react";
import { listMyApplications, type ApplicationStatus } from "@/lib/api/applications";
import { LEVEL_LABEL, formatStartDate } from "@/lib/training-level";
import { StatusBadge } from "@/components/applications/status-badge";
import { Button } from "@/components/ui/button";
import { mediaSrc } from "@/lib/media";

const NEXT_STEP: Record<ApplicationStatus, string> = {
  PENDING: "We're reviewing your application. You'll be emailed when your entrance assessment is ready.",
  ASSESSMENT_PENDING: "Your entrance assessment is ready to take.",
  ASSESSED: "Assessment complete — the team will make a decision shortly.",
  ACCEPTED: "You're enrolled. Class details will follow before the start date.",
  REJECTED: "Not accepted this time. You're welcome to apply for another training.",
  WAITLISTED: "You're on the waitlist. We'll contact you if a place opens up.",
};

function AppliedBanner() {
  const params = useSearchParams();
  if (params.get("applied") !== "1") return null;
  return (
    <div
      role="status"
      className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
    >
      <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0" />
      <p>
        <span className="font-semibold">Application submitted.</span> We&apos;ve emailed you a confirmation — track its
        progress here.
      </p>
    </div>
  );
}

export default function MyApplicationsPage() {
  const { data, isLoading, isError } = useQuery({ queryKey: ["applications", "mine"], queryFn: listMyApplications });
  const applications = data?.applications ?? [];

  return (
    <div className="space-y-6">
      <Suspense fallback={null}>
        <AppliedBanner />
      </Suspense>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">My applications</h2>
          <p className="mt-1 text-sm text-muted-foreground">Track the status of every training you&apos;ve applied for.</p>
        </div>
        <Button asChild className="self-start rounded-full sm:self-auto">
          <Link href="/apply">New application</Link>
        </Button>
      </div>

      {isLoading && (
        <div className="space-y-4">
          {[0, 1].map((i) => (
            <div key={i} className="h-36 animate-pulse rounded-3xl border border-border/70 bg-card shadow-[0_1px_2px_rgb(11_17_36/0.04),0_12px_32px_-24px_rgb(11_17_36/0.25)]" />
          ))}
        </div>
      )}

      {isError && <p className="text-sm text-destructive">Couldn&apos;t load your applications. Please refresh.</p>}

      {!isLoading && !isError && applications.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
          <FileText className="mx-auto h-12 w-12 text-muted-foreground/40" />
          <h3 className="mt-4 font-bold text-foreground">No applications yet</h3>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
            Pick a free training that matches your level and apply in a couple of minutes.
          </p>
          <Button asChild className="mt-6 rounded-full">
            <Link href="/trainings">Browse trainings</Link>
          </Button>
        </div>
      )}

      <ul className="space-y-4">
        {applications.map((a) => (
          <li key={a.id} className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-[0_1px_2px_rgb(11_17_36/0.04),0_12px_32px_-24px_rgb(11_17_36/0.25)]">
            <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start">
              <div className="relative h-32 w-full flex-shrink-0 overflow-hidden rounded-xl bg-muted sm:h-20 sm:w-32">
                {a.training.coverImage && (
                  <Image src={mediaSrc(a.training.coverImage)} alt="" fill sizes="(max-width: 640px) 100vw, 128px" className="object-cover" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      href={`/trainings/${a.training.slug}`}
                      className="font-bold text-foreground hover:text-primary"
                    >
                      {a.training.title}
                    </Link>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Applied {formatStartDate(a.createdAt)} · Level selected: {LEVEL_LABEL[a.levelSelected]}
                      {a.training.startDate && ` · Starts ${formatStartDate(a.training.startDate)}`}
                    </p>
                  </div>
                  <StatusBadge status={a.status} />
                </div>
                <p className="mt-3 text-sm text-foreground/85">{NEXT_STEP[a.status]}</p>
                {a.reviewNote && (
                  <div className="mt-3 flex gap-2 rounded-2xl bg-tint-indigo/50 p-3 text-sm">
                    <MessageSquareText className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary" />
                    <p className="text-foreground/85">
                      <span className="font-semibold">Note from the team:</span> {a.reviewNote}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
