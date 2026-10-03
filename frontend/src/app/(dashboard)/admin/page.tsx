"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, CheckCircle2, ClipboardCheck, FileText, GraduationCap, Hourglass, Layers } from "lucide-react";
import { useAuthStore } from "@/lib/store/auth-store";
import { listTrainings } from "@/lib/api/trainings";
import { applicationStats } from "@/lib/api/applications";
import { attemptStats } from "@/lib/api/attempts";
import { LEVEL_BADGE, LEVEL_LABEL, formatStartDate } from "@/lib/training-level";
import { StatCard } from "@/components/dashboard/stat-card";
import { SeatsChart } from "@/components/dashboard/seats-chart";
import { cn } from "@/lib/utils";

export default function AdminDashboardPage() {
  const user = useAuthStore((s) => s.user);
  const { data, isLoading } = useQuery({ queryKey: ["trainings"], queryFn: () => listTrainings() });
  const trainings = data?.trainings ?? [];
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["applications", "stats"],
    queryFn: applicationStats,
  });
  const { data: resultStats, isLoading: resultStatsLoading } = useQuery({
    queryKey: ["attempts", "stats"],
    queryFn: () => attemptStats(),
  });
  const show = (n: number) => (isLoading ? "…" : n);
  const showStat = (n: number | undefined) => (statsLoading ? "…" : (n ?? 0));
  const passRate =
    resultStats && resultStats.total > 0 ? `${Math.round((resultStats.passed / resultStats.total) * 100)}%` : "—";
  const awaiting =
    (stats?.byStatus.PENDING ?? 0) + (stats?.byStatus.ASSESSED ?? 0) + (stats?.byStatus.WAITLISTED ?? 0);

  const upcoming = [...trainings]
    .filter((t) => t.startDate)
    .sort((a, b) => (a.startDate! < b.startDate! ? -1 : 1));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Hello, {user?.name?.split(" ")[0]}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {user?.role === "SUPER_ADMIN" ? "Super admin" : "Instructor"} overview of the training program.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={GraduationCap} label="Active trainings" value={show(trainings.length)} />
        <Link href="/admin/applications" className="rounded-2xl transition-transform hover:-translate-y-0.5">
          <StatCard icon={FileText} label="Applications" value={showStat(stats?.total)} tone="secondary" />
        </Link>
        <Link href="/admin/applications" className="rounded-2xl transition-transform hover:-translate-y-0.5">
          <StatCard
            icon={Hourglass}
            label="Awaiting a decision"
            value={showStat(awaiting)}
            hint="Pending, assessed or waitlisted"
          />
        </Link>
        <Link href="/admin/applications" className="rounded-2xl transition-transform hover:-translate-y-0.5">
          <StatCard icon={CheckCircle2} label="Accepted" value={showStat(stats?.byStatus.ACCEPTED)} tone="secondary" />
        </Link>
        <Link href="/admin/results" className="rounded-2xl transition-transform hover:-translate-y-0.5">
          <StatCard
            icon={ClipboardCheck}
            label="Assessment pass rate"
            value={resultStatsLoading ? "…" : passRate}
            hint={resultStats ? `${resultStats.total} completed` : undefined}
          />
        </Link>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-2">
            <Layers className="h-4 w-4 text-primary" />
            <h3 className="font-bold text-foreground">Seats by training</h3>
          </div>
          {isLoading ? (
            <div className="h-40 animate-pulse rounded-xl bg-muted" />
          ) : trainings.length === 0 ? (
            <p className="text-sm text-muted-foreground">No active trainings yet.</p>
          ) : (
            <SeatsChart trainings={trainings} />
          )}
        </section>

        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-primary" />
              <h3 className="font-bold text-foreground">Upcoming starts</h3>
            </div>
            <Link href="/trainings" className="text-sm font-semibold text-primary hover:text-secondary">
              Public list
            </Link>
          </div>
          <ul className="space-y-3">
            {upcoming.map((t) => (
              <li key={t.id} className="flex items-center gap-3 rounded-xl border border-border p-3">
                <div className="flex h-12 w-12 flex-shrink-0 flex-col items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <span className="text-[10px] font-semibold uppercase">
                    {new Date(t.startDate!).toLocaleDateString("en-US", { month: "short" })}
                  </span>
                  <span className="text-lg font-bold leading-none">{new Date(t.startDate!).getUTCDate()}</span>
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">{t.title}</p>
                  <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                    <span className={cn("rounded-full px-2 py-0.5 font-semibold", LEVEL_BADGE[t.level])}>
                      {LEVEL_LABEL[t.level]}
                    </span>
                    {formatStartDate(t.startDate)}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
