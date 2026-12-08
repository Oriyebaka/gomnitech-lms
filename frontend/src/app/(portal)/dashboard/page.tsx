"use client";

import Link from "next/link";
import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowUpRight,
  CalendarDays,
  ClipboardCheck,
  GraduationCap,
  Layers,
  Sparkles,
  UserPlus,
  Users,
} from "lucide-react";
import { useAuthStore } from "@/lib/store/auth-store";
import { listTrainings } from "@/lib/api/trainings";
import { listMyApplications, type ApplicationStatus } from "@/lib/api/applications";
import { listMyEnrollments } from "@/lib/api/enrollments";
import { LEVEL_BADGE, LEVEL_LABEL, formatStartDate } from "@/lib/training-level";
import { StatCard } from "@/components/dashboard/stat-card";
import { Panel, PanelHeader } from "@/components/dashboard/panel";
import { RadialGauge } from "@/components/dashboard/radial-gauge";
import { StatusBadge } from "@/components/applications/status-badge";
import { cn } from "@/lib/utils";
import { mediaSrc } from "@/lib/media";

const TODAY = new Intl.DateTimeFormat("en-US", { weekday: "long", day: "numeric", month: "long" });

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

const ENROLLMENT_BADGE = {
  ACTIVE: "bg-tint-teal text-on-teal",
  COMPLETED: "bg-tint-indigo text-on-indigo",
  WITHDRAWN: "bg-muted text-muted-foreground",
} as const;

const ENROLLMENT_LABEL = { ACTIVE: "Active", COMPLETED: "Completed", WITHDRAWN: "Withdrawn" } as const;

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

  const nextStartParts = nextStart
    ? {
        value: new Date(nextStart).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        hint: String(new Date(nextStart).getUTCFullYear()),
      }
    : { value: "TBA", hint: undefined as string | undefined };

  // Best graded attempt across their applications, for the personal score gauge.
  const bestAttempt = applications
    .flatMap((a) => a.attempts)
    .filter((t) => t.percentage != null)
    .sort((a, b) => (b.percentage ?? 0) - (a.percentage ?? 0))[0];

  return (
    <div className="space-y-5 sm:space-y-6">
      <header className="flex flex-col gap-4 pt-1 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 lg:max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-[11px] font-medium text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-secondary" />
            {TODAY.format(new Date())}
          </span>
          <h2 className="mt-3 text-[28px] font-bold leading-[1.1] tracking-tight text-foreground sm:text-4xl lg:text-[40px]">
            Welcome, {user?.name?.split(" ")[0]} —{" "}
            <span className="text-primary">this is where you start</span>
          </h2>
        </div>
        <Link
          href="/apply"
          className="inline-flex flex-shrink-0 items-center gap-1.5 self-start rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 lg:self-auto"
        >
          Apply for a training
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </header>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard icon={GraduationCap} tint="indigo" label="Open trainings" value={isLoading ? "…" : trainings.length} />
        <StatCard icon={Users} tint="teal" label="Seats available" value={isLoading ? "…" : totalSeats} />
        <StatCard
          icon={CalendarDays}
          tint="violet"
          label="Next cohort starts"
          // Day and month as the value, year as the hint — the full date truncates
          // in a half-width card on a phone.
          value={isLoading ? "…" : nextStartParts.value}
          hint={nextStartParts.hint}
        />
        <StatCard
          icon={ClipboardCheck}
          tint="coral"
          label="Applications sent"
          value={applications.length}
          hint={enrollments.length > 0 ? `${enrollments.length} enrollment${enrollments.length === 1 ? "" : "s"}` : undefined}
        />
      </div>

      <div className="grid gap-4 sm:gap-5 xl:grid-cols-12">
        <Panel className="xl:col-span-7">
          <PanelHeader icon={Layers} title="Your path" />
          <ol className="grid gap-2.5 sm:grid-cols-2">
            {PATH.map((step, i) => {
              const done = i < currentStep;
              const current = i === currentStep;
              const linkHref =
                i === 1 ? "/dashboard/assessments" : i === 2 && enrollments.length > 0 ? "/dashboard/enrollments" : null;

              const content = (
                <>
                  <span
                    className={cn(
                      "flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-2xl",
                      current ? "bg-ink text-white" : done ? "bg-tint-teal text-on-teal" : "bg-muted text-muted-foreground"
                    )}
                  >
                    <step.icon className="h-[18px] w-[18px]" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground">
                      {i + 1}. {step.title}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">{step.body}</p>
                  </div>
                  {current && (
                    <span className="ml-auto flex-shrink-0 rounded-full bg-tint-coral px-2 py-0.5 text-[10px] font-bold text-on-coral">
                      NOW
                    </span>
                  )}
                </>
              );

              const className = cn(
                "flex h-full items-center gap-3 rounded-2xl border p-3.5 transition-colors",
                current ? "border-ink/20 bg-tint-indigo/60" : done ? "border-secondary/25 bg-tint-teal/40" : "border-border/70"
              );

              return (
                <li key={step.title} aria-current={current ? "step" : undefined}>
                  {linkHref ? (
                    <Link href={linkHref} className={cn(className, "hover:border-primary/50")}>
                      {content}
                    </Link>
                  ) : (
                    <div className={className}>{content}</div>
                  )}
                </li>
              );
            })}
          </ol>
        </Panel>

        <div className="xl:col-span-5">
          {bestAttempt ? (
            <div className="h-full rounded-3xl bg-ink p-5 text-white sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h3 className="text-[15px] font-bold tracking-tight">Your best score</h3>
                <Link href="/dashboard/results" className="text-xs font-semibold text-secondary hover:text-white">
                  Results
                </Link>
              </div>
              <RadialGauge
                value={bestAttempt.percentage ?? 0}
                label={bestAttempt.passed ? "Passed" : "Not passed yet"}
                caption={`${bestAttempt.score ?? 0} correct · submitted ${formatStartDate(bestAttempt.submittedAt)}`}
              />
            </div>
          ) : (
            <div className="flex h-full flex-col justify-between rounded-3xl bg-ink p-5 text-white sm:p-6">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold">
                  <Sparkles className="h-3 w-3" />
                  Next up
                </span>
                <h3 className="mt-4 text-xl font-bold leading-snug sm:text-2xl">
                  Take your entrance assessment to get placed at the right level.
                </h3>
              </div>
              <Link
                href="/dashboard/assessments"
                className="mt-5 inline-flex w-fit items-center gap-1.5 rounded-full bg-secondary px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
              >
                Go to assessments
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          )}
        </div>
      </div>

      {(applications.length > 0 || enrollments.length > 0) && (
        <div
          className={cn(
            "grid gap-4 sm:gap-5",
            // Only split into columns when both panels are actually present —
            // a lone panel in a 2-col grid leaves half the row empty.
            applications.length > 0 && enrollments.length > 0 && "xl:grid-cols-2"
          )}
        >
          {applications.length > 0 && (
            <Panel>
              <PanelHeader
                title="Latest applications"
                action={
                  <Link href="/dashboard/applications" className="text-xs font-semibold text-primary hover:text-secondary">
                    View all
                  </Link>
                }
              />
              <ul className="space-y-2.5">
                {applications.slice(0, 3).map((a) => (
                  <li
                    key={a.id}
                    className="flex flex-col gap-2 rounded-2xl border border-border/70 p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">{a.training.title}</p>
                      <p className="text-xs text-muted-foreground">Applied {formatStartDate(a.createdAt)}</p>
                    </div>
                    <StatusBadge status={a.status} className="self-start sm:self-auto" />
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          {enrollments.length > 0 && (
            <Panel>
              <PanelHeader
                title="My enrollments"
                action={
                  <Link href="/dashboard/enrollments" className="text-xs font-semibold text-primary hover:text-secondary">
                    View all
                  </Link>
                }
              />
              <ul className="space-y-2.5">
                {enrollments.slice(0, 3).map((e) => (
                  <li
                    key={e.id}
                    className="flex flex-col gap-2 rounded-2xl border border-border/70 p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">{e.training.title}</p>
                      <p className="text-xs text-muted-foreground">Enrolled {formatStartDate(e.enrolledAt)}</p>
                    </div>
                    <span
                      className={cn(
                        "self-start rounded-full px-2.5 py-1 text-xs font-semibold sm:self-auto",
                        ENROLLMENT_BADGE[e.status]
                      )}
                    >
                      {ENROLLMENT_LABEL[e.status]}
                    </span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>
      )}

      <Panel>
        <PanelHeader
          icon={GraduationCap}
          title="Open trainings"
          action={
            <Link href="/trainings" className="text-xs font-semibold text-primary hover:text-secondary">
              View all
            </Link>
          }
        />
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {trainings.map((t) => (
            <li key={t.id} className="overflow-hidden rounded-2xl border border-border/70">
              <div className="relative h-28 w-full bg-muted">
                {t.coverImage && (
                  <Image src={mediaSrc(t.coverImage)} alt="" fill sizes="(max-width: 640px) 100vw, 320px" className="object-cover" />
                )}
              </div>
              <div className="p-3.5">
                <p className="truncate text-sm font-semibold text-foreground">{t.title}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className={cn("rounded-full px-2 py-0.5 font-semibold", LEVEL_BADGE[t.level])}>
                    {LEVEL_LABEL[t.level]}
                  </span>
                  {t.startDate && <span>Starts {formatStartDate(t.startDate)}</span>}
                </div>
                <Link
                  href={`/apply?training=${t.slug}`}
                  className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-border px-3 py-2 text-sm font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-tint-indigo hover:text-on-indigo"
                >
                  Apply
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
