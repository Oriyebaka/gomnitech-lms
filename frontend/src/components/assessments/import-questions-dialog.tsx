"use client";

import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, Upload } from "lucide-react";
import { importQuestions, type ImportResult } from "@/lib/api/assessments";
import { ApiError } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface ImportQuestionsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  assessmentId: string;
}

export function ImportQuestionsDialog({ open, onOpenChange, assessmentId }: ImportQuestionsDialogProps) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () => importQuestions(assessmentId, file!),
    onSuccess: (res) => {
      setResult(res);
      queryClient.invalidateQueries({ queryKey: ["assessment", assessmentId] });
    },
    onError: (err) => setFormError(err instanceof ApiError ? err.message : "Something went wrong. Please try again."),
  });

  function handleClose() {
    setFile(null);
    setResult(null);
    setFormError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && handleClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Import questions from CSV</DialogTitle>
          <DialogDescription>
            Columns: <code>text</code>, <code>option1</code>…<code>option6</code> (at least 2),{" "}
            <code>correctIndex</code> (0-based, against the options you filled in), <code>explanation</code>{" "}
            (optional).
          </DialogDescription>
        </DialogHeader>

        {result ? (
          <div className="space-y-3 text-sm">
            <p className="flex items-center gap-2 font-medium text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              {result.importedCount} question{result.importedCount === 1 ? "" : "s"} imported.
            </p>
            {result.errors.length > 0 && (
              <div>
                <p className="mb-2 flex items-center gap-2 font-medium text-amber-700">
                  <AlertTriangle className="h-4 w-4" />
                  {result.errors.length} row{result.errors.length === 1 ? "" : "s"} skipped
                </p>
                <ul className="max-h-48 space-y-1 overflow-y-auto rounded-lg bg-surface p-3">
                  {result.errors.map((e, i) => (
                    <li key={i} className="text-muted-foreground">
                      Row {e.row}: {e.message}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <label htmlFor="csv-file" className="sr-only">
              CSV file
            </label>
            <input
              ref={fileInputRef}
              id="csv-file"
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="block w-full text-sm file:mr-3 file:rounded-full file:border-0 file:bg-primary file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white"
            />
            {formError && (
              <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {formError}
              </p>
            )}
          </div>
        )}

        <DialogFooter>
          {result ? (
            <Button onClick={handleClose}>Done</Button>
          ) : (
            <>
              <Button type="button" variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <Button disabled={!file || mutation.isPending} onClick={() => mutation.mutate()}>
                <Upload className="h-4 w-4" />
                {mutation.isPending ? "Importing…" : "Import"}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
