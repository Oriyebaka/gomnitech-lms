"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Archive, GraduationCap, Plus } from "lucide-react";
import { archiveTraining, listAdminTrainings, type Training } from "@/lib/api/trainings";
import { LEVEL_BADGE, LEVEL_LABEL, formatStartDate } from "@/lib/training-level";
import { TrainingFormDialog } from "@/components/trainings/training-form-dialog";
import { DataTable, type Column } from "@/components/data-table/data-table";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function AdminTrainingsPage() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Training | undefined>(undefined);

  const { data, isLoading, isError } = useQuery({ queryKey: ["trainings", "admin"], queryFn: listAdminTrainings });
  const trainings = data?.trainings ?? [];

  const archiveMutation = useMutation({
    mutationFn: archiveTraining,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["trainings"] });
    },
  });

  function openCreate() {
    setEditing(undefined);
    setDialogOpen(true);
  }

  function openEdit(training: Training) {
    setEditing(training);
    setDialogOpen(true);
  }

  function confirmArchive(training: Training) {
    if (window.confirm(`Archive "${training.title}"? It will no longer accept applications.`)) {
      archiveMutation.mutate(training.id);
    }
  }

  const columns: Column<Training>[] = [
    {
      header: "Training",
      cell: (t) => <span className="font-semibold text-foreground">{t.title}</span>,
    },
    {
      header: "Level",
      cell: (t) => (
        <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", LEVEL_BADGE[t.level])}>
          {LEVEL_LABEL[t.level]}
        </span>
      ),
    },
    { header: "Capacity", cell: (t) => t.capacity ?? "—" },
    { header: "Starts", cell: (t) => formatStartDate(t.startDate) ?? "TBA" },
    {
      header: "Status",
      cell: (t) => (
        <span
          className={cn(
            "rounded-full px-2.5 py-1 text-xs font-semibold",
            t.isActive ? "bg-emerald-50 text-emerald-700" : "bg-muted text-muted-foreground"
          )}
        >
          {t.isActive ? "Active" : "Inactive"}
        </span>
      ),
    },
    {
      header: "Actions",
      className: "text-right",
      cell: (t) => (
        <div className="flex justify-end gap-2">
          <Button size="icon-sm" variant="outline" aria-label="Archive" onClick={() => confirmArchive(t)}>
            <Archive className="h-4 w-4" />
          </Button>
          <Button size="sm" variant="outline" className="rounded-full" onClick={() => openEdit(t)}>
            Edit
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Trainings</h2>
          <p className="mt-1 text-sm text-muted-foreground">What the public site and applications draw from.</p>
        </div>
        <Button onClick={openCreate} className="self-start rounded-full sm:self-auto">
          <Plus className="h-4 w-4" />
          Create training
        </Button>
      </div>

      <section className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-[0_1px_2px_rgb(11_17_36/0.04),0_12px_32px_-24px_rgb(11_17_36/0.25)]">
        {isError ? (
          <p className="p-6 text-sm text-destructive">Couldn&apos;t load trainings. Please refresh.</p>
        ) : (
          <DataTable
            columns={columns}
            rows={trainings}
            getRowId={(t) => t.id}
            loading={isLoading}
            empty={
              <div className="py-10 text-center">
                <GraduationCap className="mx-auto mb-3 h-10 w-10 text-muted-foreground/40" />
                <p>No trainings yet. Create one to get started.</p>
              </div>
            }
            renderMobile={(t) => (
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-semibold text-foreground">{t.title}</p>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-1 text-xs font-semibold",
                      t.isActive ? "bg-emerald-50 text-emerald-700" : "bg-muted text-muted-foreground"
                    )}
                  >
                    {t.isActive ? "Active" : "Inactive"}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">
                  {LEVEL_LABEL[t.level]} · Capacity {t.capacity ?? "—"} · Starts {formatStartDate(t.startDate) ?? "TBA"}
                </p>
                <div className="flex gap-2 pt-1">
                  <Button size="icon-sm" variant="outline" aria-label="Archive" onClick={() => confirmArchive(t)}>
                    <Archive className="h-4 w-4" />
                  </Button>
                  <Button size="sm" variant="outline" className="rounded-full" onClick={() => openEdit(t)}>
                    Edit
                  </Button>
                </div>
              </div>
            )}
          />
        )}
      </section>

      <TrainingFormDialog open={dialogOpen} onOpenChange={setDialogOpen} training={editing} />
    </div>
  );
}
