"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Hourglass, Mail, Phone, XCircle } from "lucide-react";
import { decideApplication, type Application, type Decision } from "@/lib/api/applications";
import { ApiError } from "@/lib/api/client";
import { decisionSchema } from "@/lib/validation/applications";
import { LEVEL_LABEL, formatStartDate } from "@/lib/training-level";
import { StatusBadge } from "@/components/applications/status-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const FINAL = new Set(["ACCEPTED", "REJECTED"]);

interface ReviewDialogProps {
  application: Application | null;
  onClose: () => void;
}

export function ReviewDialog({ application, onClose }: ReviewDialogProps) {
  const queryClient = useQueryClient();
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (status: Decision) => decideApplication(application!.id, { status, note: note.trim() || undefined }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["applications"] });
      handleClose();
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again."),
  });

  function handleClose() {
    setNote("");
    setError(null);
    onClose();
  }

  function decide(status: Decision) {
    const parsed = decisionSchema.safeParse({ note });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid note");
      return;
    }
    setError(null);
    mutation.mutate(status);
  }

  const locked = application ? FINAL.has(application.status) : false;

  return (
    <Dialog open={!!application} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        {application && (
          <>
            <DialogHeader>
              <DialogTitle>{application.user.name}</DialogTitle>
              <DialogDescription>
                Applied {formatStartDate(application.createdAt)} for {application.training.title}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={application.status} />
                <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-foreground/80">
                  Level selected: {LEVEL_LABEL[application.levelSelected]}
                </span>
              </div>

              <div className="grid gap-2 rounded-xl bg-surface p-3">
                <a href={`mailto:${application.user.email}`} className="inline-flex items-center gap-2 hover:text-primary">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  {application.user.email}
                </a>
                {application.user.phone && (
                  <span className="inline-flex items-center gap-2">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    {application.user.phone}
                  </span>
                )}
              </div>

              <div>
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Motivation</p>
                <p className="whitespace-pre-line leading-relaxed text-foreground/90">{application.motivation}</p>
              </div>

              {application.reviewNote && (
                <div>
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Previous note{application.reviewedBy ? ` · ${application.reviewedBy.name}` : ""}
                  </p>
                  <p className="text-foreground/90">{application.reviewNote}</p>
                </div>
              )}

              {locked ? (
                <p className="rounded-xl bg-muted p-3 text-muted-foreground">
                  This application is final and can&apos;t be changed.
                </p>
              ) : (
                <div>
                  <label htmlFor="decision-note" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Note to applicant (optional)
                  </label>
                  <textarea
                    id="decision-note"
                    rows={3}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Included in the decision email"
                    className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  />
                </div>
              )}

              {error && (
                <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-destructive">
                  {error}
                </p>
              )}
            </div>

            {!locked && (
              <DialogFooter className="gap-2 sm:gap-2">
                <Button
                  variant="outline"
                  className="border-rose-200 text-rose-700 hover:bg-rose-50 hover:text-rose-800"
                  disabled={mutation.isPending}
                  onClick={() => decide("REJECTED")}
                >
                  <XCircle className="h-4 w-4" />
                  Reject
                </Button>
                {application.status !== "WAITLISTED" && (
                  <Button
                    variant="outline"
                    className="border-amber-200 text-amber-800 hover:bg-amber-50"
                    disabled={mutation.isPending}
                    onClick={() => decide("WAITLISTED")}
                  >
                    <Hourglass className="h-4 w-4" />
                    Waitlist
                  </Button>
                )}
                <Button disabled={mutation.isPending} onClick={() => decide("ACCEPTED")}>
                  <CheckCircle2 className="h-4 w-4" />
                  Accept
                </Button>
              </DialogFooter>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
