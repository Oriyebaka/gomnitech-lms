"use client";

import Link from "next/link";
import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CalendarDays, ClipboardCheck, GraduationCap, Layers, UserPlus, Users } from "lucide-react";
import { useAuthStore } from "@/lib/store/auth-store";
import { listTrainings } from "@/lib/api/trainings";
import { listMyApplications, type ApplicationStatus } from "@/lib/api/applications";
import { listMyEnrollments } from "@/lib/api/enrollments";
import { LEVEL_BADGE, LEVEL_LABEL, formatStartDate } from "@/lib/training-level";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusBadge } from "@/components/applications/status-badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const PATH = [
  { icon: UserPlus, title: "Apply", body: "Choose a training" },
  { icon: ClipboardCheck, title: "Assessment", body: "Timed entrance test" },
  { icon: Layers, title: "Placement", body: "Join your class" },
  { icon: GraduationCap, title: "Certification", body: "Token fee only" },
];

/** Which PATH step the student is currently on, given their latest application. */
const STEP_FOR_STATUS: Record<ApplicationStatus, number> = {
  PENDING: 1,
  ASSESSMENT_PENDING: 1,
  ASSESSED: 2,
  WAITLISTED: 2,
  ACCEPTED: 3,
  REJECTED: 0,
};

export default function StudentDashboardPage() {
  const user = useAuthStore((s) => s.user);
  const { data, isLoading } = useQuery({ queryKey: ["trainings"], queryFn: () => listTrainings() });
  const trainings = data?.trainings ?? [];
  const { data: appsData } = useQuery({ queryKey: ["applications", "mine"], queryFn: listMyApplications });
  const applications = appsData?.applications ?? [];
  const { data: enrollmentsData } = useQuery({ queryKey: ["enrollments", "mine"], queryFn: listMyEnrollments });
  const enrollments = enrollmentsData?.enrollments ?? [];
  // Furthest any application has got — a newer pending one shouldn't move the path backwards.
  const currentStep = Math.max(0, ...applications.map((a) => STEP_FOR_STATUS[a.status]));

  const totalSeats = trainings.reduce((sum, t) => sum + (t.capacity ?? 0), 0);
  const nextStart = trainings
    .map((t) => t.startDate)
    .filter((d): d is string => !!d)
    .sort()[0];

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-blue-700 to-ink p-6 text-white sm:p-8">
        <div aria-hidden className="brand-pattern absolute inset-0 opacity-[0.06]" />
        <div className="relative">
          <p className="text-sm text-white/70">Student portal</p>
          <h2 className="mt-1 text-2xl font-bold sm:text-3xl">Welcome, {user?.name}</h2>
          <p className="mt-2 max-w-xl text-sm text-white/80 sm:text-base">
            Pick a free training, apply, and take the entrance assessment to get placed at the right level.
          </p>
          <Button asChild variant="secondary" className="mt-5 rounded-full">
            <Link href="/apply">
              Apply for a training
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={GraduationCap} label="Open trainings" value={isLoading ? "…" : trainings.length} />
        <StatCard icon={Users} label="Seats available" value={isLoading ? "…" : totalSeats} tone="secondary" />
        <StatCard
          icon={CalendarDays}
          label="Next cohort starts"
          value={isLoading ? "…" : (formatStartDate(nextStart ?? null) ?? "TBA")}
        />
      </div>

      {applications.length > 0 && (
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-4">
            <h3 className="font-bold text-foreground">Latest applications</h3>
            <Link href="/dashboard/applications" className="text-sm font-semibold text-primary hover:text-secondary">
              View all
            </Link>
          </div>
          <ul className="mt-4 divide-y divide-border">
            {applications.slice(0, 3).map((a) => (
              <li key={a.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-foreground">{a.training.title}</p>
                  <p className="text-xs text-muted-foreground">Applied {formatStartDate(a.createdAt)}</p>
                </div>
                <StatusBadge status={a.status} className="self-start sm:self-auto" />
              </li>
            ))}
          </ul>
        </section>
      )}

      {enrollments.length > 0 && (
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-4">
            <h3 className="font-bold text-foreground">My enrollments</h3>
            <Link href="/dashboard/enrollments" className="text-sm font-semibold text-primary hover:text-secondary">
              View all
            </Link>
          </div>
          <ul className="mt-4 divide-y divide-border">
            {enrollments.slice(0, 3).map((e) => (
              <li key={e.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-foreground">{e.training.title}</p>
                  <p className="text-xs text-muted-foreground">Enrolled {formatStartDate(e.enrolledAt)}</p>
                </div>
                <span
                  className={cn(
                    "self-start rounded-full px-2.5 py-1 text-xs font-semibold sm:self-auto",
                    e.status === "ACTIVE"
                      ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200"
                      : e.status === "COMPLETED"
                        ? "bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200"
                        : "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200"
                  )}
                >
                  {e.status === "ACTIVE" ? "Active" : e.status === "COMPLETED" ? "Completed" : "Withdrawn"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <h3 className="font-bold text-foreground">Your path</h3>
        <ol className="mt-5 grid gap-4 sm:grid-cols-4">
          {PATH.map((step, i) => {
            const isAssessmentStep = i === 1;
            const isPlacementStep = i === 2;
            const linkHref = isAssessmentStep
              ? "/dashboard/assessments"
              : isPlacementStep && enrollments.length > 0
                ? "/dashboard/enrollments"
                : null;
            const content = (
              <>
                <span
                  className={cn(
                    "flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl",
                    i === currentStep
                      ? "bg-primary text-white"
                      : i < currentStep
                        ? "bg-secondary text-white"
                        : "bg-muted text-muted-foreground"
                  )}
                >
                  <step.icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    {i + 1}. {step.title}
                  </p>
                  <p className="text-xs text-muted-foreground">{step.body}</p>
                </div>
              </>
            );
            const className = cn(
              "flex items-center gap-3 rounded-xl border p-4 sm:flex-col sm:items-start",
              i === currentStep ? "border-primary/40 bg-primary/5" : "border-border",
              i < currentStep && "border-secondary/30 bg-secondary/5",
              linkHref && "transition-colors hover:border-primary"
            );

            return (
              <li key={step.title} aria-current={i === currentStep ? "step" : undefined}>
                {linkHref ? (
                  <Link href={linkHref} className={className}>
                    {content}
                  </Link>
                ) : (
                  <div className={className}>{content}</div>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <div className="flex items-center justify-between gap-4">
          <h3 className="font-bold text-foreground">Open trainings</h3>
          <Link href="/trainings" className="text-sm font-semibold text-primary hover:text-secondary">
            View all
          </Link>
        </div>
        <ul className="mt-4 divide-y divide-border">
          {trainings.map((t) => (
            <li key={t.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center">
              <div className="relative h-14 w-20 flex-shrink-0 overflow-hidden rounded-lg bg-muted">
                {t.coverImage && <Image src={t.coverImage} alt="" fill sizes="80px" className="object-cover" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-foreground">{t.title}</p>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className={cn("rounded-full px-2 py-0.5 font-semibold", LEVEL_BADGE[t.level])}>
                    {LEVEL_LABEL[t.level]}
                  </span>
                  {t.startDate && <span>Starts {formatStartDate(t.startDate)}</span>}
                </div>
              </div>
              <Button asChild size="sm" variant="outline" className="self-start rounded-full sm:self-auto">
                <Link href={`/apply?training=${t.slug}`}>Apply</Link>
              </Button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
