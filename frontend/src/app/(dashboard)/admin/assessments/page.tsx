"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Archive, ClipboardCheck, Plus } from "lucide-react";
import { archiveAssessment, listAssessments, type AssessmentSummary } from "@/lib/api/assessments";
import { LEVEL_LABEL } from "@/lib/training-level";
import { AssessmentFormDialog } from "@/components/assessments/assessment-form-dialog";
import { DataTable, type Column } from "@/components/data-table/data-table";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function AdminAssessmentsPage() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<AssessmentSummary | undefined>(undefined);

  const { data, isLoading, isError } = useQuery({ queryKey: ["assessments"], queryFn: () => listAssessments() });
  const assessments = data?.assessments ?? [];

  const archiveMutation = useMutation({
    mutationFn: archiveAssessment,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["assessments"] }),
  });

  function openCreate() {
    setEditing(undefined);
    setDialogOpen(true);
  }

  function openEdit(assessment: AssessmentSummary) {
    setEditing(assessment);
    setDialogOpen(true);
  }

  function confirmArchive(assessment: AssessmentSummary) {
    if (window.confirm(`Archive "${assessment.title}"? Students will no longer be matched to it.`)) {
      archiveMutation.mutate(assessment.id);
    }
  }

  const columns: Column<AssessmentSummary>[] = [
    {
      header: "Assessment",
      cell: (a) => (
        <Link href={`/admin/assessments/${a.id}`} className="font-semibold text-foreground hover:text-primary">
          {a.title}
        </Link>
      ),
    },
    {
      header: "Applies to",
      cell: (a) => (a.training ? a.training.title : `${LEVEL_LABEL[a.level!]} (level-wide)`),
    },
    { header: "Questions", cell: (a) => a._count.questions },
    { header: "Pass mark", cell: (a) => `${a.passMark}%` },
    { header: "Duration", cell: (a) => `${a.durationMinutes} min` },
    {
      header: "Status",
      cell: (a) => (
        <span
          className={cn(
            "rounded-full px-2.5 py-1 text-xs font-semibold",
            a.isActive ? "bg-emerald-50 text-emerald-700" : "bg-muted text-muted-foreground"
          )}
        >
          {a.isActive ? "Active" : "Inactive"}
        </span>
      ),
    },
    {
      header: "Actions",
      className: "text-right",
      cell: (a) => (
        <div className="flex justify-end gap-2">
          <Button size="icon-sm" variant="outline" aria-label="Archive" onClick={() => confirmArchive(a)}>
            <Archive className="h-4 w-4" />
          </Button>
          <Button size="sm" variant="outline" className="rounded-full" onClick={() => openEdit(a)}>
            Edit
          </Button>
          <Button asChild size="sm" className="rounded-full">
            <Link href={`/admin/assessments/${a.id}`}>Manage</Link>
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Assessments</h2>
          <p className="mt-1 text-sm text-muted-foreground">Entrance tests students take after applying.</p>
        </div>
        <Button onClick={openCreate} className="self-start rounded-full sm:self-auto">
          <Plus className="h-4 w-4" />
          Create assessment
        </Button>
      </div>

      <section className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-[0_1px_2px_rgb(11_17_36/0.04),0_12px_32px_-24px_rgb(11_17_36/0.25)]">
        {isError ? (
          <p className="p-6 text-sm text-destructive">Couldn&apos;t load assessments. Please refresh.</p>
        ) : (
          <DataTable
            columns={columns}
            rows={assessments}
            getRowId={(a) => a.id}
            loading={isLoading}
            empty={
              <div className="py-10 text-center">
                <ClipboardCheck className="mx-auto mb-3 h-10 w-10 text-muted-foreground/40" />
                <p>No assessments yet. Create one to get started.</p>
              </div>
            }
            renderMobile={(a) => (
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <Link href={`/admin/assessments/${a.id}`} className="font-semibold text-foreground">
                    {a.title}
                  </Link>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-1 text-xs font-semibold",
                      a.isActive ? "bg-emerald-50 text-emerald-700" : "bg-muted text-muted-foreground"
                    )}
                  >
                    {a.isActive ? "Active" : "Inactive"}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">
                  {a.training ? a.training.title : `${LEVEL_LABEL[a.level!]} (level-wide)`} · {a._count.questions}{" "}
                  questions · {a.passMark}% to pass · {a.durationMinutes} min
                </p>
                <div className="flex gap-2 pt-1">
                  <Button size="icon-sm" variant="outline" aria-label="Archive" onClick={() => confirmArchive(a)}>
                    <Archive className="h-4 w-4" />
                  </Button>
                  <Button size="sm" variant="outline" className="rounded-full" onClick={() => openEdit(a)}>
                    Edit
                  </Button>
                  <Button asChild size="sm" className="rounded-full">
                    <Link href={`/admin/assessments/${a.id}`}>Manage</Link>
                  </Button>
                </div>
              </div>
            )}
          />
        )}
      </section>

      <AssessmentFormDialog open={dialogOpen} onOpenChange={setDialogOpen} assessment={editing} />
    </div>
  );
}
