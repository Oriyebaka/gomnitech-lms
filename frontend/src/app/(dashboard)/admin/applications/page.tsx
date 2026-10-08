"use client";

import { useEffect, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Download, RotateCcw, Search } from "lucide-react";
import {
  applicationStats,
  exportApplications,
  listApplications,
  type Application,
  type ApplicationFilters,
  type ApplicationStatus,
} from "@/lib/api/applications";
import { saveBlob } from "@/lib/api/client";
import { listTrainings, type Level } from "@/lib/api/trainings";
import { LEVEL_LABEL, formatStartDate } from "@/lib/training-level";
import { DataTable, Pagination, type Column } from "@/components/data-table/data-table";
import { STATUS_META, StatusBadge } from "@/components/applications/status-badge";
import { ReviewDialog } from "@/components/applications/review-dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 20;
const STATUSES = Object.keys(STATUS_META) as ApplicationStatus[];
const CONTROL =
  "h-10 rounded-lg border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

type Filters = Omit<ApplicationFilters, "page" | "pageSize" | "q">;

export default function AdminApplicationsPage() {
  const [filters, setFilters] = useState<Filters>({});
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [reviewing, setReviewing] = useState<Application | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  async function handleExport() {
    setIsExporting(true);
    try {
      const blob = await exportApplications({ ...filters, q: q || undefined });
      saveBlob(blob, "applications.xlsx");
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
  const { data: stats } = useQuery({ queryKey: ["applications", "stats"], queryFn: applicationStats });
  const { data, isLoading, isError, isFetching } = useQuery({
    queryKey: ["applications", "admin", { ...filters, q, page }],
    queryFn: () => listApplications({ ...filters, q: q || undefined, page, pageSize: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });

  function update<K extends keyof Filters>(key: K, value: Filters[K] | "") {
    setFilters((f) => ({ ...f, [key]: value || undefined }));
    setPage(1);
  }

  function reset() {
    setFilters({});
    setSearch("");
    setQ("");
    setPage(1);
  }

  const hasFilters = Object.values(filters).some(Boolean) || !!q;

  const columns: Column<Application>[] = [
    {
      header: "Applicant",
      cell: (a) => (
        <div className="min-w-0">
          <p className="font-semibold text-foreground">{a.user.name}</p>
          <p className="truncate text-xs text-muted-foreground">{a.user.email}</p>
        </div>
      ),
    },
    { header: "Training", cell: (a) => <span className="text-foreground/90">{a.training.title}</span> },
    { header: "Level", cell: (a) => LEVEL_LABEL[a.levelSelected] },
    {
      header: "Applied",
      cell: (a) => <span className="whitespace-nowrap">{formatStartDate(a.createdAt)}</span>,
    },
    { header: "Status", cell: (a) => <StatusBadge status={a.status} /> },
    {
      header: "Action",
      className: "text-right",
      cell: (a) => (
        <Button size="sm" variant="outline" className="rounded-full" onClick={() => setReviewing(a)}>
          Review
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Applications</h2>
          <p className="mt-1 text-sm text-muted-foreground">Review applicants and accept, waitlist or reject them.</p>
        </div>
        <Button variant="outline" className="rounded-full" onClick={handleExport} disabled={isExporting}>
          <Download className="h-4 w-4" />
          {isExporting ? "Exporting…" : "Export to Excel"}
        </Button>
      </div>

      {/* Status counts double as quick filters */}
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        <button
          type="button"
          onClick={() => update("status", "")}
          aria-pressed={!filters.status}
          className={cn(
            "shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-colors",
            !filters.status ? "border-primary bg-primary text-white" : "border-border bg-card hover:border-primary/40"
          )}
        >
          All <span className="ml-1 opacity-75">{stats?.total ?? "–"}</span>
        </button>
        {STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => update("status", s)}
            aria-pressed={filters.status === s}
            className={cn(
              "shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-colors",
              filters.status === s
                ? "border-primary bg-primary text-white"
                : "border-border bg-card hover:border-primary/40"
            )}
          >
            {STATUS_META[s].label} <span className="ml-1 opacity-75">{stats?.byStatus[s] ?? 0}</span>
          </button>
        ))}
      </div>

      <section className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-[0_1px_2px_rgb(11_17_36/0.04),0_12px_32px_-24px_rgb(11_17_36/0.25)]">
        <div className="grid gap-3 border-b border-border p-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_0.8fr_0.8fr_0.8fr_auto]">
          <label className="relative sm:col-span-2 lg:col-span-1">
            <span className="sr-only">Search applicants</span>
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
          <label className={cn(CONTROL, "flex items-center gap-2 focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50")}>
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">From</span>
            <input
              type="date"
              aria-label="Applied from"
              value={filters.from ?? ""}
              max={filters.to}
              onChange={(e) => update("from", e.target.value)}
              className="min-w-0 flex-1 bg-transparent outline-none"
            />
          </label>
          <label className={cn(CONTROL, "flex items-center gap-2 focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50")}>
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">To</span>
            <input
              type="date"
              aria-label="Applied to"
              value={filters.to ?? ""}
              min={filters.from}
              onChange={(e) => update("to", e.target.value)}
              className="min-w-0 flex-1 bg-transparent outline-none"
            />
          </label>
          <Button variant="ghost" onClick={reset} disabled={!hasFilters} className="h-10">
            <RotateCcw className="h-4 w-4" />
            Reset
          </Button>
        </div>

        {isError ? (
          <p className="p-6 text-sm text-destructive">Couldn&apos;t load applications. Please refresh.</p>
        ) : (
          <div className={cn("transition-opacity", isFetching && !isLoading && "opacity-60")}>
            <DataTable
              columns={columns}
              rows={data?.items ?? []}
              getRowId={(a) => a.id}
              loading={isLoading}
              empty={hasFilters ? "No applications match these filters." : "No applications yet."}
              renderMobile={(a) => (
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground">{a.user.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{a.user.email}</p>
                    </div>
                    <StatusBadge status={a.status} />
                  </div>
                  <p className="text-sm text-foreground/85">
                    {a.training.title} · {LEVEL_LABEL[a.levelSelected]}
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Applied {formatStartDate(a.createdAt)}</span>
                    <Button size="sm" variant="outline" className="rounded-full" onClick={() => setReviewing(a)}>
                      Review
                    </Button>
                  </div>
                </div>
              )}
            />
          </div>
        )}

        {data && data.total > 0 && (
          <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPageChange={setPage} />
        )}
      </section>

      <ReviewDialog application={reviewing} onClose={() => setReviewing(null)} />
    </div>
  );
}
