"use client";

import { useEffect, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { BarChart3, CheckCircle2, Download, RotateCcw, Search, Target, XCircle } from "lucide-react";
import { attemptStats, exportAttempts, listAttempts, type AttemptFilters, type AttemptResultItem } from "@/lib/api/attempts";
import { saveBlob } from "@/lib/api/client";
import { listTrainings, type Level } from "@/lib/api/trainings";
import { LEVEL_LABEL, formatStartDate } from "@/lib/training-level";
import { ATTEMPT_STATUS_META } from "@/lib/attempt-status";
import { DataTable, Pagination, type Column } from "@/components/data-table/data-table";
import { StatCard } from "@/components/dashboard/stat-card";
import { DistributionChart } from "@/components/results/distribution-chart";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 20;
const CONTROL =
  "h-10 rounded-lg border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

type Filters = Omit<AttemptFilters, "page" | "pageSize" | "q">;

export default function AdminResultsPage() {
  const [filters, setFilters] = useState<Filters>({});
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [isExporting, setIsExporting] = useState(false);

  async function handleExport() {
    setIsExporting(true);
    try {
      const blob = await exportAttempts({ ...filters, q: q || undefined });
      saveBlob(blob, "results.xlsx");
    } finally {
      setIsExporting(false);
    }
  }

  useEffect(() => {
    const id = setTimeout(() => {
      setQ(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(id);
  }, [search]);

  const { data: trainingsData } = useQuery({ queryKey: ["trainings"], queryFn: () => listTrainings() });
  const { data: stats } = useQuery({ queryKey: ["attempts", "stats"], queryFn: () => attemptStats() });
  const { data, isLoading, isError, isFetching } = useQuery({
    queryKey: ["attempts", "admin", { ...filters, q, page }],
    queryFn: () => listAttempts({ ...filters, q: q || undefined, page, pageSize: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });

  function update<K extends keyof Filters>(key: K, value: Filters[K] | "") {
    setFilters((f) => ({ ...f, [key]: value === "" ? undefined : value }));
    setPage(1);
  }

  function reset() {
    setFilters({});
    setSearch("");
    setQ("");
    setPage(1);
  }

  const hasFilters = Object.values(filters).some((v) => v !== undefined) || !!q;

  const columns: Column<AttemptResultItem>[] = [
    {
      header: "Student",
      cell: (a) => (
        <div className="min-w-0">
          <p className="font-semibold text-foreground">{a.user.name}</p>
          <p className="truncate text-xs text-muted-foreground">{a.user.email}</p>
        </div>
      ),
    },
    { header: "Training", cell: (a) => <span className="text-foreground/90">{a.application.training.title}</span> },
    { header: "Assessment", cell: (a) => a.assessment.title },
    {
      header: "Score",
      cell: (a) => (
        <span className="font-semibold text-foreground">
          {a.score} ({Math.round(a.percentage ?? 0)}%)
        </span>
      ),
    },
    {
      header: "Result",
      cell: (a) => (
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold",
            a.passed ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
          )}
        >
          {a.passed ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
          {a.passed ? "Passed" : "Failed"}
        </span>
      ),
    },
    {
      header: "Status",
      cell: (a) => {
        const meta = ATTEMPT_STATUS_META[a.status];
        return (
          <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset", meta.className)}>
            <meta.icon className="h-3.5 w-3.5" />
            {meta.label}
          </span>
        );
      },
    },
    { header: "Submitted", cell: (a) => <span className="whitespace-nowrap">{formatStartDate(a.submittedAt)}</span> },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Results</h2>
          <p className="mt-1 text-sm text-muted-foreground">Entrance assessment outcomes across every training.</p>
        </div>
        <Button variant="outline" className="rounded-full" onClick={handleExport} disabled={isExporting}>
          <Download className="h-4 w-4" />
          {isExporting ? "Exporting…" : "Export to Excel"}
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard icon={BarChart3} tint="indigo" label="Total attempts" value={stats?.total ?? "…"} />
        <StatCard
          icon={CheckCircle2}
          tint="teal"
          label="Passed"
          value={stats?.passed ?? "…"}
          badge={stats && stats.total > 0 ? `${Math.round((stats.passed / stats.total) * 100)}%` : undefined}
        />
        <StatCard icon={XCircle} tint="coral" label="Failed" value={stats?.failed ?? "…"} />
        <StatCard
          icon={Target}
          tint="violet"
          label="Average score"
          value={stats ? `${Math.round(stats.averagePercentage)}%` : "…"}
        />
      </div>

      <section className="rounded-3xl border border-border/70 bg-card shadow-[0_1px_2px_rgb(11_17_36/0.04),0_12px_32px_-24px_rgb(11_17_36/0.25)] p-5 sm:p-6">
        <h3 className="mb-4 font-bold text-foreground">Score distribution</h3>
        {stats && stats.total > 0 ? (
          <DistributionChart distribution={stats.distribution} />
        ) : (
          <p className="py-10 text-center text-sm text-muted-foreground">No completed attempts yet.</p>
        )}
      </section>

      <section className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-[0_1px_2px_rgb(11_17_36/0.04),0_12px_32px_-24px_rgb(11_17_36/0.25)]">
        <div className="grid gap-3 border-b border-border p-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_0.8fr_0.8fr_auto]">
          <label className="relative sm:col-span-2 lg:col-span-1">
            <span className="sr-only">Search students</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or email"
              className={cn(CONTROL, "w-full pl-9")}
            />
          </label>
          <select
            aria-label="Training"
            value={filters.trainingId ?? ""}
            onChange={(e) => update("trainingId", e.target.value)}
            className={CONTROL}
          >
            <option value="">All trainings</option>
            {trainingsData?.trainings.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
          <select
            aria-label="Level"
            value={filters.level ?? ""}
            onChange={(e) => update("level", e.target.value as Level | "")}
            className={CONTROL}
          >
            <option value="">All levels</option>
            {(Object.keys(LEVEL_LABEL) as Level[]).map((l) => (
              <option key={l} value={l}>
                {LEVEL_LABEL[l]}
              </option>
            ))}
          </select>
          <select
            aria-label="Result"
            value={filters.passed === undefined ? "" : String(filters.passed)}
            onChange={(e) => update("passed", e.target.value === "" ? "" : e.target.value === "true")}
            className={CONTROL}
          >
            <option value="">All results</option>
            <option value="true">Passed</option>
            <option value="false">Failed</option>
          </select>
          <Button variant="ghost" onClick={reset} disabled={!hasFilters} className="h-10">
            <RotateCcw className="h-4 w-4" />
            Reset
          </Button>
        </div>

        {isError ? (
          <p className="p-6 text-sm text-destructive">Couldn&apos;t load results. Please refresh.</p>
        ) : (
          <div className={cn("transition-opacity", isFetching && !isLoading && "opacity-60")}>
            <DataTable
              columns={columns}
              rows={data?.items ?? []}
              getRowId={(a) => a.id}
              loading={isLoading}
              empty={hasFilters ? "No results match these filters." : "No completed attempts yet."}
              renderMobile={(a) => {
                const meta = ATTEMPT_STATUS_META[a.status];
                return (
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-foreground">{a.user.name}</p>
                        <p className="truncate text-xs text-muted-foreground">{a.user.email}</p>
                      </div>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold",
                          a.passed ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                        )}
                      >
                        {a.passed ? "Passed" : "Failed"}
                      </span>
                    </div>
                    <p className="text-sm text-foreground/85">
                      {a.application.training.title} · {a.score} ({Math.round(a.percentage ?? 0)}%)
                    </p>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 ring-1 ring-inset", meta.className)}>
                        {meta.label}
                      </span>
                      <span>{formatStartDate(a.submittedAt)}</span>
                    </div>
                  </div>
                );
              }}
            />
          </div>
        )}

        {data && data.total > 0 && (
          <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPageChange={setPage} />
        )}
      </section>
    </div>
  );
}
