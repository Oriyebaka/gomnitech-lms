"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  GraduationCap,
  Hourglass,
  Layers,
  MessageSquareQuote,
  Plus,
  Sparkles,
} from "lucide-react";
import { useAuthStore } from "@/lib/store/auth-store";
import { listTrainings } from "@/lib/api/trainings";
import { applicationKeywords, applicationStats, listApplications } from "@/lib/api/applications";
import { attemptStats } from "@/lib/api/attempts";
import { LEVEL_BADGE, LEVEL_LABEL, formatStartDate } from "@/lib/training-level";
import { StatCard, ProgressDashes } from "@/components/dashboard/stat-card";
import { Panel, PanelHeader } from "@/components/dashboard/panel";
import { SeatsChart } from "@/components/dashboard/seats-chart";
import { RadialGauge } from "@/components/dashboard/radial-gauge";
import { LevelTreemap, type TreemapRow } from "@/components/dashboard/level-treemap";
import { WordCloud } from "@/components/dashboard/word-cloud";
import { cn } from "@/lib/utils";

const TODAY = new Intl.DateTimeFormat("en-US", { weekday: "long", day: "numeric", month: "long" });

export default function AdminDashboardPage() {
  const user = useAuthStore((s) => s.user);

  const { data, isLoading } = useQuery({ queryKey: ["trainings"], queryFn: () => listTrainings() });
  const trainings = data?.trainings ?? [];

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["applications", "stats"],
    queryFn: applicationStats,
  });
  const { data: resultStats } = useQuery({ queryKey: ["attempts", "stats"], queryFn: () => attemptStats() });
  const { data: keywordData } = useQuery({ queryKey: ["applications", "keywords"], queryFn: applicationKeywords });

  // A wide page of applications, used only to size the treemap by training.
  const { data: appPage } = useQuery({
    queryKey: ["applications", "admin", "treemap"],
    queryFn: () => listApplications({ page: 1, pageSize: 100 }),
  });

  const show = (n: number) => (isLoading ? "…" : n);
  const showStat = (n: number | undefined) => (statsLoading ? "…" : (n ?? 0));

  const total = stats?.total ?? 0;
  const accepted = stats?.byStatus.ACCEPTED ?? 0;
  const awaiting =
    (stats?.byStatus.PENDING ?? 0) + (stats?.byStatus.ASSESSED ?? 0) + (stats?.byStatus.WAITLISTED ?? 0);
  const passRate = resultStats && resultStats.total > 0 ? (resultStats.passed / resultStats.total) * 100 : 0;
  const acceptShare = total > 0 ? Math.round((accepted / total) * 100) : 0;

  const upcoming = [...trainings].filter((t) => t.startDate).sort((a, b) => (a.startDate! < b.startDate! ? -1 : 1));

  // Applications per training, shaded by that training's level.
  const treemapRows: TreemapRow[] = (() => {
    const byTraining = new Map<string, TreemapRow>();
    for (const a of appPage?.items ?? []) {
      const key = a.training.id;
      const row = byTraining.get(key);
      if (row) row.size += 1;
      else byTraining.set(key, { name: a.training.title, size: 1, level: a.training.level });
    }
    return [...byTraining.values()].sort((a, b) => b.size - a.size);
  })();

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Editorial header — deliberately not a card, so the page opens on type rather than another box. */}
      <header className="flex flex-col gap-4 pt-1 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 lg:max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-[11px] font-medium text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-secondary" />
            {TODAY.format(new Date())}
          </span>
          <h2 className="mt-3 text-[28px] font-bold leading-[1.1] tracking-tight text-foreground sm:text-4xl lg:text-[40px]">
            Hello, {user?.name?.split(" ")[0]} —{" "}
            <span className="text-primary">here&apos;s where the program stands</span>
          </h2>
        </div>
        <div className="flex flex-shrink-0 flex-wrap gap-2">
          <Link
            href="/admin/trainings"
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary"
          >
            <Plus className="h-4 w-4" />
            New training
          </Link>
          <Link
            href="/admin/applications"
            className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          >
            Review applications
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </header>

      {/* Stat strip */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Link href="/admin/trainings" className="rounded-3xl">
          <StatCard
            icon={GraduationCap}
            tint="indigo"
            label="Active trainings"
            value={show(trainings.length)}
            className="h-full"
          />
        </Link>
        <Link href="/admin/applications" className="rounded-3xl">
          <StatCard
            icon={FileText}
            tint="teal"
            label="Applications"
            value={showStat(stats?.total)}
            badge={total > 0 ? `${acceptShare}% accepted` : undefined}
            className="h-full"
          />
        </Link>
        <Link href="/admin/applications" className="rounded-3xl">
          <StatCard
            icon={Hourglass}
            tint="coral"
            label="Awaiting a decision"
            value={showStat(awaiting)}
            hint="Pending, assessed or waitlisted"
            className="h-full"
          >
            <ProgressDashes filled={total > 0 ? Math.round((awaiting / total) * 8) : 0} total={8} tint="coral" />
          </StatCard>
        </Link>
        <Link href="/admin/applications" className="rounded-3xl">
          <StatCard
            icon={CheckCircle2}
            tint="violet"
            label="Accepted"
            value={showStat(accepted)}
            className="h-full"
          />
        </Link>
      </div>

      {/* Composition + assessment outcome */}
      <div className="grid gap-4 sm:gap-5 xl:grid-cols-12">
        <Panel className="xl:col-span-7">
          <PanelHeader
            icon={Layers}
            title="Where applications are going"
            action={
              <Link href="/admin/applications" className="text-xs font-semibold text-primary hover:text-secondary">
                All applications
              </Link>
            }
          />
          <LevelTreemap rows={treemapRows} />
        </Panel>

        <div className="flex flex-col rounded-3xl bg-ink p-5 text-white sm:p-6 xl:col-span-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h3 className="text-[15px] font-bold tracking-tight">Assessment outcome</h3>
            <Link href="/admin/results" className="text-xs font-semibold text-secondary hover:text-white">
              Results
            </Link>
          </div>
          <RadialGauge
            value={passRate}
            label="Pass rate"
            caption={
              resultStats
                ? `${resultStats.passed} of ${resultStats.total} completed attempts`
                : "No completed attempts yet"
            }
          />
          <dl className="mt-auto grid grid-cols-3 gap-3 border-t border-white/10 pt-4 sm:pt-5">
            {[
              { k: "Passed", v: resultStats?.passed ?? 0 },
              { k: "Failed", v: resultStats?.failed ?? 0 },
              { k: "Avg score", v: resultStats ? `${Math.round(resultStats.averagePercentage)}%` : "—" },
            ].map((s) => (
              <div key={s.k}>
                <dt className="text-[11px] text-white/55">{s.k}</dt>
                <dd className="mt-0.5 text-lg font-bold">{s.v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {/* Schedule + seats */}
      <div className="grid gap-4 sm:gap-5 xl:grid-cols-12">
        <Panel className="xl:col-span-5">
          <PanelHeader icon={Layers} title="Seats by training" />
          {isLoading ? (
            <div className="h-40 animate-pulse rounded-2xl bg-muted" />
          ) : trainings.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">No active trainings yet.</p>
          ) : (
            <SeatsChart trainings={trainings} />
          )}
        </Panel>

        <Panel className="xl:col-span-7">
          <PanelHeader
            icon={CalendarDays}
            title="Upcoming starts"
            action={
              <Link href="/trainings" className="text-xs font-semibold text-primary hover:text-secondary">
                Public list
              </Link>
            }
          />
          {isLoading ? (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-[72px] animate-pulse rounded-2xl bg-muted" />
              ))}
            </div>
          ) : upcoming.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">No upcoming start dates yet.</p>
          ) : (
            <ul className="space-y-2.5">
              {upcoming.map((t) => (
                <li key={t.id}>
                  <Link
                    href="/admin/trainings"
                    className="group flex items-center gap-3 rounded-2xl border border-border/70 p-3 transition-colors hover:border-primary/40 hover:bg-tint-indigo/50"
                  >
                    <div className="flex h-12 w-12 flex-shrink-0 flex-col items-center justify-center rounded-2xl bg-tint-indigo text-on-indigo">
                      <span className="text-[10px] font-semibold uppercase">
                        {new Date(t.startDate!).toLocaleDateString("en-US", { month: "short" })}
                      </span>
                      <span className="text-lg font-bold leading-none">{new Date(t.startDate!).getUTCDate()}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-foreground">{t.title}</p>
                      <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                        <span className={cn("rounded-full px-2 py-0.5 font-semibold", LEVEL_BADGE[t.level])}>
                          {LEVEL_LABEL[t.level]}
                        </span>
                        {formatStartDate(t.startDate)}
                      </div>
                    </div>
                    <ArrowUpRight className="h-4 w-4 flex-shrink-0 text-muted-foreground/0 transition-colors group-hover:text-primary" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel>
        <PanelHeader
          icon={MessageSquareQuote}
          title="What applicants write about"
          action={
            <span className="inline-flex items-center gap-1 rounded-full bg-tint-teal px-2.5 py-1 text-[11px] font-semibold text-on-teal">
              <Sparkles className="h-3 w-3" />
              From motivations
            </span>
          }
        />
        <WordCloud keywords={keywordData?.keywords ?? []} />
      </Panel>

      <Panel className="bg-tint-indigo/50" padded={false}>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-4 text-xs text-on-indigo sm:px-6">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <ClipboardCheck className="h-3.5 w-3.5" />
            {resultStats?.total ?? 0} attempts completed
          </span>
          <span className="opacity-70">{awaiting} applications need a decision</span>
          <span className="opacity-70">{trainings.length} trainings open for applications</span>
          <Link href="/admin/results" className="ml-auto font-semibold hover:underline">
            See all results
          </Link>
        </div>
      </Panel>
    </div>
  );
}
