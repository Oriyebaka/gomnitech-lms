"use client";

import { use, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  Circle,
  Pencil,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import { archiveQuestion, getAssessment, reorderQuestions, type AdminQuestion } from "@/lib/api/assessments";
import { LEVEL_LABEL } from "@/lib/training-level";
import { AssessmentFormDialog } from "@/components/assessments/assessment-form-dialog";
import { QuestionFormDialog } from "@/components/assessments/question-form-dialog";
import { ImportQuestionsDialog } from "@/components/assessments/import-questions-dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function ManageAssessmentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const queryClient = useQueryClient();

  const [editAssessmentOpen, setEditAssessmentOpen] = useState(false);
  const [questionDialog, setQuestionDialog] = useState<{ open: boolean; question?: AdminQuestion }>({ open: false });
  const [importOpen, setImportOpen] = useState(false);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["assessment", id],
    queryFn: () => getAssessment(id),
  });
  const assessment = data?.assessment;

  const archiveQuestionMutation = useMutation({
    mutationFn: (questionId: string) => archiveQuestion(id, questionId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["assessment", id] }),
  });

  const reorderMutation = useMutation({
    mutationFn: (questionIds: string[]) => reorderQuestions(id, questionIds),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["assessment", id] }),
  });

  function move(index: number, direction: -1 | 1) {
    if (!assessment) return;
    const ids = assessment.questions.map((q) => q.id);
    const target = index + direction;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    reorderMutation.mutate(ids);
  }

  function confirmDeleteQuestion(question: AdminQuestion) {
    if (window.confirm("Delete this question? This can't be undone.")) {
      archiveQuestionMutation.mutate(question.id);
    }
  }

  if (isLoading) {
    return <div className="h-64 animate-pulse rounded-2xl bg-muted" />;
  }

  if (isError || !assessment) {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-center">
        <p className="text-foreground">Couldn&apos;t load this assessment.</p>
        <Button asChild variant="outline" className="rounded-full">
          <Link href="/admin/assessments">
            <ArrowLeft className="h-4 w-4" />
            Back to assessments
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        href="/admin/assessments"
        className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-primary"
      >
        <ArrowLeft className="h-4 w-4" />
        All assessments
      </Link>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-2xl font-bold text-foreground">{assessment.title}</h2>
            <span
              className={cn(
                "rounded-full px-2.5 py-1 text-xs font-semibold",
                assessment.isActive ? "bg-emerald-50 text-emerald-700" : "bg-muted text-muted-foreground"
              )}
            >
              {assessment.isActive ? "Active" : "Inactive"}
            </span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {assessment.training ? assessment.training.title : `${LEVEL_LABEL[assessment.level!]} (level-wide)`} ·{" "}
            {assessment.passMark}% to pass · {assessment.durationMinutes} min ·{" "}
            {assessment.showExplanations ? "Explanations shown after submit" : "Explanations hidden"}
          </p>
        </div>
        <Button variant="outline" className="rounded-full" onClick={() => setEditAssessmentOpen(true)}>
          <Pencil className="h-4 w-4" />
          Edit assessment
        </Button>
      </div>

      <section className="rounded-3xl border border-border/70 bg-card shadow-[0_1px_2px_rgb(11_17_36/0.04),0_12px_32px_-24px_rgb(11_17_36/0.25)] p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-bold text-foreground">Questions ({assessment.questions.length})</h3>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" className="rounded-full" onClick={() => setImportOpen(true)}>
              <Upload className="h-4 w-4" />
              Import CSV
            </Button>
            <Button size="sm" className="rounded-full" onClick={() => setQuestionDialog({ open: true })}>
              <Plus className="h-4 w-4" />
              Add question
            </Button>
          </div>
        </div>

        {assessment.questions.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            No questions yet. Add one, or import a batch from CSV.
          </p>
        ) : (
          <ol className="space-y-3">
            {assessment.questions.map((q, index) => (
              <li key={q.id} className="rounded-xl border border-border p-4">
                <div className="flex items-start gap-3">
                  <div className="flex flex-shrink-0 flex-col items-center gap-1 pt-1">
                    <button
                      type="button"
                      aria-label="Move up"
                      disabled={index === 0 || reorderMutation.isPending}
                      onClick={() => move(index, -1)}
                      className="text-muted-foreground hover:text-primary disabled:opacity-30"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <span className="text-xs font-semibold text-muted-foreground">{index + 1}</span>
                    <button
                      type="button"
                      aria-label="Move down"
                      disabled={index === assessment.questions.length - 1 || reorderMutation.isPending}
                      onClick={() => move(index, 1)}
                      className="text-muted-foreground hover:text-primary disabled:opacity-30"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-foreground">{q.text}</p>
                    <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
                      {q.options.map((opt, i) => (
                        <li
                          key={i}
                          className={cn(
                            "flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm",
                            i === q.correctIndex ? "bg-emerald-50 text-emerald-800" : "text-foreground/80"
                          )}
                        >
                          {i === q.correctIndex ? (
                            <CheckCircle2 className="h-4 w-4 flex-shrink-0 text-emerald-600" />
                          ) : (
                            <Circle className="h-4 w-4 flex-shrink-0 text-muted-foreground/40" />
                          )}
                          {opt}
                        </li>
                      ))}
                    </ul>
                    {q.explanation && (
                      <p className="mt-2 text-sm text-muted-foreground">
                        <span className="font-semibold">Explanation:</span> {q.explanation}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-shrink-0 gap-1">
                    <Button
                      size="icon-sm"
                      variant="outline"
                      aria-label="Edit question"
                      onClick={() => setQuestionDialog({ open: true, question: q })}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button size="icon-sm" variant="outline" aria-label="Delete question" onClick={() => confirmDeleteQuestion(q)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      <AssessmentFormDialog open={editAssessmentOpen} onOpenChange={setEditAssessmentOpen} assessment={assessment} />
      <QuestionFormDialog
        open={questionDialog.open}
        onOpenChange={(open) => setQuestionDialog((s) => ({ ...s, open }))}
        assessmentId={id}
        question={questionDialog.question}
      />
      <ImportQuestionsDialog open={importOpen} onOpenChange={setImportOpen} assessmentId={id} />
    </div>
  );
}
