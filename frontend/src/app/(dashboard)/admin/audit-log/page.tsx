"use client";

import { useEffect, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { RotateCcw, ScrollText, Search } from "lucide-react";
import { getAuditLogFacets, listAuditLog, type AuditLogEntry, type AuditLogFilters } from "@/lib/api/audit-log";
import { SuperAdminOnly } from "@/components/dashboard/super-admin-only";
import { DataTable, Pagination, type Column } from "@/components/data-table/data-table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 25;
const CONTROL =
  "h-10 rounded-lg border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

const ACTION_CLASS: Record<string, string> = {
  create: "bg-emerald-50 text-emerald-700",
  createMany: "bg-emerald-50 text-emerald-700",
  update: "bg-sky-50 text-sky-700",
  updateMany: "bg-sky-50 text-sky-700",
  upsert: "bg-sky-50 text-sky-700",
  delete: "bg-rose-50 text-rose-700",
  deleteMany: "bg-rose-50 text-rose-700",
};

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
}

type Filters = Omit<AuditLogFilters, "page" | "pageSize">;

function AuditLogTable() {
  const [filters, setFilters] = useState<Filters>({});
  const [page, setPage] = useState(1);
  const [viewing, setViewing] = useState<AuditLogEntry | null>(null);

  const { data: facets } = useQuery({ queryKey: ["audit-log", "facets"], queryFn: getAuditLogFacets });
  const { data, isLoading, isError, isFetching } = useQuery({
    queryKey: ["audit-log", "admin", { ...filters, page }],
    queryFn: () => listAuditLog({ ...filters, page, pageSize: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });

  function update<K extends keyof Filters>(key: K, value: Filters[K] | "") {
    setFilters((f) => ({ ...f, [key]: value || undefined }));
    setPage(1);
  }

  function reset() {
    setFilters({});
    setPage(1);
  }

  const hasFilters = Object.values(filters).some(Boolean);

  const columns: Column<AuditLogEntry>[] = [
    { header: "When", cell: (e) => <span className="whitespace-nowrap">{formatDateTime(e.createdAt)}</span> },
    {
      header: "Actor",
      cell: (e) =>
        e.actor ? (
          <div className="min-w-0">
            <p className="font-medium text-foreground">{e.actor.name}</p>
            <p className="truncate text-xs text-muted-foreground">{e.actor.email}</p>
          </div>
        ) : (
          <span className="text-muted-foreground">System</span>
        ),
    },
    {
      header: "Action",
      cell: (e) => (
        <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", ACTION_CLASS[e.action] ?? "bg-muted text-muted-foreground")}>
          {e.action}
        </span>
      ),
    },
    { header: "Model", cell: (e) => e.model },
    { header: "Record", cell: (e) => <span className="font-mono text-xs text-muted-foreground">{e.recordId ?? "—"}</span> },
    { header: "IP", cell: (e) => <span className="text-xs text-muted-foreground">{e.ip ?? "—"}</span> },
    {
      header: "Diff",
      className: "text-right",
      cell: (e) => (
        <button type="button" onClick={() => setViewing(e)} className="text-sm font-medium text-primary hover:text-secondary">
          View
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Audit log</h2>
        <p className="mt-1 text-sm text-muted-foreground">Every create, update and delete, with who did it and from where.</p>
      </div>

      <section className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-[0_1px_2px_rgb(11_17_36/0.04),0_12px_32px_-24px_rgb(11_17_36/0.25)]">
        <div className="grid gap-3 border-b border-border p-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr_auto]">
          <select aria-label="Model" value={filters.model ?? ""} onChange={(e) => update("model", e.target.value)} className={CONTROL}>
            <option value="">All models</option>
            {facets?.models.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <select aria-label="Action" value={filters.action ?? ""} onChange={(e) => update("action", e.target.value)} className={CONTROL}>
            <option value="">All actions</option>
            {facets?.actions.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
          <label className={cn(CONTROL, "flex items-center gap-2 focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50")}>
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">From</span>
            <input
              type="date"
              aria-label="From"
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
              aria-label="To"
              value={filters.to ?? ""}
              min={filters.from}
              onChange={(e) => update("to", e.target.value)}
              className="min-w-0 flex-1 bg-transparent outline-none"
            />
          </label>
          <button
            type="button"
            onClick={reset}
            disabled={!hasFilters}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-transparent px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" />
            Reset
          </button>
        </div>

        {isError ? (
          <p className="p-6 text-sm text-destructive">Couldn&apos;t load the audit log. Please refresh.</p>
        ) : (
          <div className={cn("transition-opacity", isFetching && !isLoading && "opacity-60")}>
            <DataTable
              columns={columns}
              rows={data?.items ?? []}
              getRowId={(e) => e.id}
              loading={isLoading}
              empty={
                hasFilters ? (
                  "No entries match these filters."
                ) : (
                  <div className="py-10 text-center">
                    <ScrollText className="mx-auto mb-3 h-10 w-10 text-muted-foreground/40" />
                    <p>No audit entries yet.</p>
                  </div>
                )
              }
              renderMobile={(e) => (
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-foreground">{e.actor?.name ?? "System"}</p>
                      <p className="text-xs text-muted-foreground">{formatDateTime(e.createdAt)}</p>
                    </div>
                    <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", ACTION_CLASS[e.action] ?? "bg-muted text-muted-foreground")}>
                      {e.action}
                    </span>
                  </div>
                  <p className="text-sm text-foreground/85">{e.model}</p>
                  <button type="button" onClick={() => setViewing(e)} className="text-sm font-medium text-primary hover:text-secondary">
                    View diff
                  </button>
                </div>
              )}
            />
          </div>
        )}

        {data && data.total > 0 && <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPageChange={setPage} />}
      </section>

      <Dialog open={!!viewing} onOpenChange={(open) => !open && setViewing(null)}>
        <DialogContent className="max-h-[80dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {viewing?.action} {viewing?.model}
            </DialogTitle>
          </DialogHeader>
          <pre className="overflow-x-auto rounded-xl bg-muted/60 p-3 text-xs text-foreground/85">
            {viewing ? JSON.stringify(viewing.diff, null, 2) : ""}
          </pre>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function AdminAuditLogPage() {
  return (
    <SuperAdminOnly>
      <AuditLogTable />
    </SuperAdminOnly>
  );
}
