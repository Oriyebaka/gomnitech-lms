import Link from "next/link";
import { CheckCircle2, Circle, HelpCircle, XCircle } from "lucide-react";
import type { Attempt } from "@/lib/api/attempts";
import { ATTEMPT_STATUS_META, formatDateTime } from "@/lib/attempt-status";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function CompletedAttempt({ attempt }: { attempt: Attempt }) {
  const statusMeta = ATTEMPT_STATUS_META[attempt.status];

  return (
    <div className="space-y-6">
      <div
        className={cn(
          "rounded-2xl border p-6 text-center sm:p-8",
          attempt.passed ? "border-emerald-200 bg-emerald-50" : "border-rose-200 bg-rose-50"
        )}
      >
        {attempt.passed ? (
          <CheckCircle2 className="mx-auto mb-3 h-12 w-12 text-emerald-600" />
        ) : (
          <XCircle className="mx-auto mb-3 h-12 w-12 text-rose-600" />
        )}
        <p className={cn("text-3xl font-bold", attempt.passed ? "text-emerald-700" : "text-rose-700")}>
          {Math.round(attempt.percentage ?? 0)}%
        </p>
        <p className="mt-1 font-semibold text-foreground">{attempt.passed ? "You passed" : "You didn't pass this time"}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {attempt.score} of {attempt.questions.length} correct · {attempt.assessment.passMark}% required to pass
        </p>
        <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <statusMeta.icon className="h-3.5 w-3.5" />
          {statusMeta.label} {attempt.submittedAt && `on ${formatDateTime(attempt.submittedAt)}`}
        </p>
      </div>

      <div className="rounded-3xl border border-border/70 bg-card shadow-[0_1px_2px_rgb(11_17_36/0.04),0_12px_32px_-24px_rgb(11_17_36/0.25)] p-5 sm:p-6">
        <h3 className="mb-4 font-bold text-foreground">Your answers</h3>
        <ol className="space-y-4">
          {attempt.questions.map((q, index) => {
            const selected = attempt.answers[q.id];
            const reveal = attempt.reveal?.[q.id];
            return (
              <li key={q.id} className="border-b border-border pb-4 last:border-0 last:pb-0">
                <p className="mb-3 font-medium text-foreground">
                  <span className="text-muted-foreground">{index + 1}.</span> {q.text}
                </p>
                <div className="grid gap-1.5 sm:grid-cols-2">
                  {q.options.map((option, optionIndex) => {
                    const isSelected = selected === optionIndex;
                    const isCorrect = reveal && reveal.correctIndex === optionIndex;
                    return (
                      <div
                        key={optionIndex}
                        className={cn(
                          "flex items-center gap-2 rounded-lg px-3 py-2 text-sm",
                          isCorrect && "bg-emerald-50 text-emerald-800",
                          isSelected && !isCorrect && reveal && "bg-rose-50 text-rose-800",
                          isSelected && !reveal && "bg-primary/5 text-foreground"
                        )}
                      >
                        {isCorrect ? (
                          <CheckCircle2 className="h-4 w-4 flex-shrink-0 text-emerald-600" />
                        ) : isSelected ? (
                          reveal ? (
                            <XCircle className="h-4 w-4 flex-shrink-0 text-rose-600" />
                          ) : (
                            <Circle className="h-4 w-4 flex-shrink-0 fill-current text-primary" />
                          )
                        ) : (
                          <Circle className="h-4 w-4 flex-shrink-0 text-muted-foreground/30" />
                        )}
                        <span>{option}</span>
                        {isSelected && <span className="ml-auto text-xs font-medium opacity-70">Your answer</span>}
                      </div>
                    );
                  })}
                </div>
                {selected === undefined && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <HelpCircle className="h-3.5 w-3.5" />
                    Not answered
                  </p>
                )}
                {reveal?.explanation && (
                  <p className="mt-3 rounded-lg bg-surface p-3 text-sm text-foreground/85">
                    <span className="font-semibold">Explanation:</span> {reveal.explanation}
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      </div>

      <Button asChild variant="outline" className="rounded-full">
        <Link href="/dashboard/applications">Back to my applications</Link>
      </Button>
    </div>
  );
}
