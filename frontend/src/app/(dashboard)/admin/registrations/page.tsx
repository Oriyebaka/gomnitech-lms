"use client";

import { useEffect, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MailCheck, Search, RotateCcw, TriangleAlert } from "lucide-react";
import {
  listRegistrations,
  selectRegistration,
  type AdminRegistration,
  type ListRegistrationsParams,
} from "@/lib/api/registrations";
import { ApiError } from "@/lib/api/client";
import { listTrainings } from "@/lib/api/trainings";
import { LEVEL_LABEL, formatStartDate } from "@/lib/training-level";
import { DataTable, Pagination, type Column } from "@/components/data-table/data-table";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 20;
const CONTROL =
  "h-10 rounded-lg border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

type StatusFilter = NonNullable<ListRegistrationsParams["status"]>;

const STATUS_TABS: { value: StatusFilter | ""; label: string }[] = [
  { value: "", label: "All" },
  { value: "SUBMITTED", label: "Awaiting selection" },
  { value: "SELECTED", label: "Selected" },
  { value: "PAID", label: "Paid" },
];

/** Derived rather than stored: the row's timestamps already say where it is. */
function stageOf(r: AdminRegistration) {
  if (r.consumedAt) return { label: "Enrolled", tone: "bg-secondary/15 text-secondary" };
  if (r.paidAt) return { label: "Paid", tone: "bg-secondary/15 text-secondary" };
  if (r.selectedAt) return { label: "Selected", tone: "bg-primary/10 text-primary" };
  return { label: "Awaiting selection", tone: "bg-muted text-muted-foreground" };
}

export default function AdminRegistrationsPage() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<StatusFilter | "">("");
  const [trainingId, setTrainingId] = useState("");
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [actionError, setActionError] = useState<string | null>(null);
  const [justSent, setJustSent] = useState<{ email: string; emailSent: boolean } | null>(null);

  useEffect(() => {
    const id = setTimeout(() => {
      setQ(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(id);
  }, [search]);

  const { data: trainingsData } = useQuery({ queryKey: ["trainings"], queryFn: () => listTrainings() });
  const { data, isLoading, isError } = useQuery({
    queryKey: ["registrations", "admin", { status, trainingId, q, page }],
    queryFn: () =>
      listRegistrations({
        status: status || undefined,
        trainingId: trainingId || undefined,
        q: q || undefined,
        page,
        pageSize: PAGE_SIZE,
      }),
    placeholderData: keepPreviousData,
  });

  const select = useMutation({
    mutationFn: selectRegistration,
    onSuccess: (result) => {
      setActionError(null);
      setJustSent({ email: result.email, emailSent: result.emailSent });
      queryClient.invalidateQueries({ queryKey: ["registrations", "admin"] });
    },
    onError: (err) => {
      setJustSent(null);
      setActionError(err instanceof ApiError ? err.message : "Could not send that email. Please try again.");
    },
  });

  function reset() {
    setStatus("");
    setTrainingId("");
    setSearch("");
    setQ("");
    setPage(1);
  }

  const hasFilters = !!status || !!trainingId || !!q;
  const rows = data?.items ?? [];

  function selectButton(r: AdminRegistration) {
    const stage = stageOf(r);
    if (r.paidAt || r.consumedAt) {
      return <span className="text-xs text-muted-foreground">{stage.label}</span>;
    }
    const pending = select.isPending && select.variables === r.id;
    return (
      <Button
        size="sm"
        variant={r.selectedAt ? "outline" : "default"}
        className="rounded-full"
        disabled={select.isPending}
        onClick={() => {
          setActionError(null);
          select.mutate(r.id);
        }}
      >
        {pending ? "Sending…" : r.selectedAt ? "Resend link" : "Select & send link"}
      </Button>
    );
  }

  const columns: Column<AdminRegistration>[] = [
    {
      header: "Applicant",
      cell: (r) => (
        <div className="min-w-0">
          <p className="font-semibold text-foreground">{r.name}</p>
          <p className="truncate text-xs text-muted-foreground">{r.email}</p>
        </div>
      ),
    },
    { header: "Training", cell: (r) => <span className="text-foreground/90">{r.training.title}</span> },
    { header: "Level", cell: (r) => LEVEL_LABEL[r.levelSelected] },
    { header: "Registered", cell: (r) => <span className="whitespace-nowrap">{formatStartDate(r.createdAt)}</span> },
    {
      header: "Stage",
      cell: (r) => {
        const stage = stageOf(r);
        return (
          <span className={cn("inline-flex rounded-full px-2.5 py-1 text-xs font-medium", stage.tone)}>
            {stage.label}
          </span>
        );
      },
    },
    { header: "Action", className: "text-right", cell: selectButton },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Registrations</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Everyone who submitted the public form. Selecting someone emails them a congratulations message with their
          payment link — nothing is sent until you do.
        </p>
      </div>

      {justSent &&
        (justSent.emailSent ? (
          <p className="flex items-center gap-2 rounded-xl bg-secondary/10 px-4 py-3 text-sm text-foreground">
            <MailCheck className="h-4 w-4 flex-shrink-0 text-secondary" />
            Congratulations email sent to <strong>{justSent.email}</strong>.
          </p>
        ) : (
          <p className="flex items-start gap-2 rounded-xl bg-amber-500/10 px-4 py-3 text-sm text-foreground">
            <TriangleAlert className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-600" />
            <span>
              <strong>{justSent.email}</strong> was marked as selected, but no email was sent — SMTP is not
              configured on the server, so the message was only written to the server log. Set the
              <code className="mx-1 rounded bg-muted px-1">SMTP_*</code> environment variables, then use
              &ldquo;Resend link&rdquo; to deliver it.
            </span>
          </p>
        ))}
      {actionError && (
        <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {actionError}
        </p>
      )}

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.label}
            type="button"
            onClick={() => {
              setStatus(tab.value);
              setPage(1);
            }}
            aria-pressed={status === tab.value}
            className={cn(
              "shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-colors",
              status === tab.value
                ? "border-primary bg-primary text-white"
                : "border-border bg-card hover:border-primary/40"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or email"
            className={cn(CONTROL, "w-full pl-9")}
          />
        </div>
        <select
          value={trainingId}
          onChange={(e) => {
            setTrainingId(e.target.value);
            setPage(1);
          }}
          className={CONTROL}
        >
          <option value="">All trainings</option>
          {(trainingsData?.trainings ?? []).map((t) => (
            <option key={t.id} value={t.id}>
              {t.title}
            </option>
          ))}
        </select>
        {hasFilters && (
          <Button variant="ghost" className="rounded-full" onClick={reset}>
            <RotateCcw className="h-4 w-4" />
            Reset
          </Button>
        )}
      </div>

      {isError ? (
        <p className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
          Could not load registrations. Please refresh.
        </p>
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={rows}
            getRowId={(r) => r.id}
            loading={isLoading}
            empty={
              <p className="px-4 py-10 text-center text-sm text-muted-foreground">
                {hasFilters ? "No registrations match these filters." : "No one has registered yet."}
              </p>
            }
            renderMobile={(r) => {
              const stage = stageOf(r);
              return (
                <div className="space-y-3 p-4">
                  <div>
                    <p className="font-semibold text-foreground">{r.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{r.email}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span className={cn("rounded-full px-2.5 py-1 font-medium", stage.tone)}>{stage.label}</span>
                    <span>{r.training.title}</span>
                    <span>·</span>
                    <span>{LEVEL_LABEL[r.levelSelected]}</span>
                  </div>
                  <div>{selectButton(r)}</div>
                </div>
              );
            }}
          />
          <Pagination
            page={data?.page ?? page}
            pageSize={data?.pageSize ?? PAGE_SIZE}
            total={data?.total ?? 0}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
