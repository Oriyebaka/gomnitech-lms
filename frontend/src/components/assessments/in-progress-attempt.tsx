"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, Circle, Clock } from "lucide-react";
import { saveAnswer, submitAttempt, type Attempt } from "@/lib/api/attempts";
import { useCountdown, formatCountdown } from "@/lib/use-countdown";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export function InProgressAttempt({ applicationId, attempt }: { applicationId: string; attempt: Attempt }) {
  const queryClient = useQueryClient();
  const [answers, setAnswers] = useState<Record<string, number>>(attempt.answers);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const autoSubmitted = useRef(false);
  // Answers autosave in the background on click; a fast click-then-submit (or
  // the auto-submit-on-timeout below) must not race ahead of an in-flight save,
  // or that last answer is silently lost. Every save's promise is tracked here
  // so submit can await them all first.
  const pendingSaves = useRef<Set<Promise<unknown>>>(new Set());

  const remainingMs = useCountdown(attempt.deadline);
  const lowTime = remainingMs > 0 && remainingMs < 60_000;

  const answerMutation = useMutation({
    mutationFn: ({ questionId, selectedIndex }: { questionId: string; selectedIndex: number }) =>
      saveAnswer(applicationId, questionId, selectedIndex),
    onError: () => {
      // Revert the optimistic pick if the save failed (e.g. time expired server-side mid-click).
      queryClient.invalidateQueries({ queryKey: ["attempt", applicationId] });
    },
  });

  const submitMutation = useMutation({
    mutationFn: () => submitAttempt(applicationId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["attempt", applicationId] });
      queryClient.invalidateQueries({ queryKey: ["applications"] });
    },
  });

  async function handleSubmit() {
    setIsSubmitting(true);
    await Promise.all(pendingSaves.current);
    submitMutation.mutate();
  }

  useEffect(() => {
    if (remainingMs === 0 && !autoSubmitted.current) {
      autoSubmitted.current = true;
      void handleSubmit();
    }
    // handleSubmit is intentionally not a dependency: it closes over stable refs/mutations
    // and re-running this effect on every render would defeat the autoSubmitted guard.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remainingMs]);

  function selectAnswer(questionId: string, selectedIndex: number) {
    setAnswers((prev) => ({ ...prev, [questionId]: selectedIndex }));
    const promise = answerMutation.mutateAsync({ questionId, selectedIndex }).catch(() => {});
    pendingSaves.current.add(promise);
    promise.finally(() => pendingSaves.current.delete(promise));
  }

  const answeredCount = Object.keys(answers).length;
  const total = attempt.questions.length;
  const unansweredCount = total - answeredCount;

  if (remainingMs === 0) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-center">
        <Clock className="h-10 w-10 text-muted-foreground" />
        <p className="text-lg font-semibold text-foreground">Time&apos;s up — submitting your answers…</p>
      </div>
    );
  }

  return (
    <div className="pb-28">
      <div className="sticky top-16 z-20 -mx-4 mb-6 border-b border-border bg-background/95 px-4 py-3 backdrop-blur sm:top-[72px] sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-foreground">{attempt.assessment.title}</h2>
            <p className="text-xs text-muted-foreground">
              {answeredCount} of {total} answered
            </p>
          </div>
          <div
            className={cn(
              "flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold tabular-nums",
              lowTime ? "animate-pulse bg-destructive/10 text-destructive" : "bg-primary/10 text-primary"
            )}
          >
            <Clock className="h-4 w-4" />
            {formatCountdown(remainingMs)}
          </div>
        </div>
      </div>

      <ol className="space-y-5">
        {attempt.questions.map((q, index) => (
          <li key={q.id} className="rounded-3xl border border-border/70 bg-card shadow-[0_1px_2px_rgb(11_17_36/0.04),0_12px_32px_-24px_rgb(11_17_36/0.25)] p-5 sm:p-6">
            <p className="mb-4 font-semibold text-foreground">
              <span className="text-muted-foreground">{index + 1}.</span> {q.text}
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {q.options.map((option, optionIndex) => {
                const selected = answers[q.id] === optionIndex;
                return (
                  <button
                    key={optionIndex}
                    type="button"
                    onClick={() => selectAnswer(q.id, optionIndex)}
                    className={cn(
                      "flex items-start gap-2.5 rounded-xl border px-4 py-3 text-left text-sm transition-colors",
                      selected
                        ? "border-primary bg-primary/5 text-foreground"
                        : "border-border text-foreground/85 hover:border-primary/40"
                    )}
                  >
                    {selected ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary" />
                    ) : (
                      <Circle className="mt-0.5 h-4 w-4 flex-shrink-0 text-muted-foreground/40" />
                    )}
                    {option}
                  </button>
                );
              })}
            </div>
          </li>
        ))}
      </ol>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background/95 px-4 py-4 backdrop-blur sm:px-6 lg:left-64 lg:px-8">
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            {unansweredCount > 0 ? `${unansweredCount} question${unansweredCount === 1 ? "" : "s"} unanswered` : "All questions answered"}
          </p>
          <Button onClick={() => setConfirmOpen(true)} disabled={isSubmitting} size="lg" className="rounded-full">
            Submit assessment
          </Button>
        </div>
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Submit your assessment?</DialogTitle>
            <DialogDescription>
              {unansweredCount > 0 ? (
                <span className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-600" />
                  You have {unansweredCount} unanswered question{unansweredCount === 1 ? "" : "s"}. You can&apos;t
                  change your answers after submitting.
                </span>
              ) : (
                "You can't change your answers after submitting."
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              Keep working
            </Button>
            <Button disabled={isSubmitting} onClick={handleSubmit}>
              {isSubmitting ? "Submitting…" : "Submit"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
