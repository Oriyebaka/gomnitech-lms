"use client";

import { useEffect, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Circle, Plus, Trash2 } from "lucide-react";
import { addQuestion, updateQuestion, type AdminQuestion } from "@/lib/api/assessments";
import { ApiError } from "@/lib/api/client";
import { questionFormSchema, type QuestionFormValues } from "@/lib/validation/assessments";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { cn } from "@/lib/utils";

const FIELD_CLASS =
  "w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

interface QuestionFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  assessmentId: string;
  question?: AdminQuestion;
}

const EMPTY_OPTIONS = [{ value: "" }, { value: "" }, { value: "" }, { value: "" }];

export function QuestionFormDialog({ open, onOpenChange, assessmentId, question }: QuestionFormDialogProps) {
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const isEdit = !!question;

  const form = useForm<QuestionFormValues>({
    resolver: zodResolver(questionFormSchema),
    defaultValues: { text: "", options: EMPTY_OPTIONS, correctIndex: 0, explanation: "" },
  });
  const { fields, append, remove } = useFieldArray({ control: form.control, name: "options" });

  useEffect(() => {
    if (!open) return;
    if (question) {
      form.reset({
        text: question.text,
        options: question.options.map((value) => ({ value })),
        correctIndex: question.correctIndex,
        explanation: question.explanation ?? "",
      });
    } else {
      form.reset({ text: "", options: EMPTY_OPTIONS, correctIndex: 0, explanation: "" });
    }
    setFormError(null);
  }, [open, question, form]);

  const options = form.watch("options");
  const correctIndex = form.watch("correctIndex");
  // Non-empty options only, reindexed — matches the backend's "2 to 6 non-blank options" rule.
  const filled = options.map((o, i) => ({ ...o, originalIndex: i })).filter((o) => o.value.trim().length > 0);

  const mutation = useMutation({
    mutationFn: (values: QuestionFormValues) => {
      const filledOptions = values.options.map((o) => o.value.trim()).filter(Boolean);
      const payload = {
        text: values.text,
        options: filledOptions,
        correctIndex: values.correctIndex,
        explanation: values.explanation || undefined,
      };
      return isEdit ? updateQuestion(assessmentId, question.id, payload) : addQuestion(assessmentId, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assessment", assessmentId] });
      onOpenChange(false);
    },
    onError: (err) => setFormError(err instanceof ApiError ? err.message : "Something went wrong. Please try again."),
  });

  function onSubmit(values: QuestionFormValues) {
    // `correctIndex` is already tracked as a position within the non-empty options
    // (set that way by the picker below), which is exactly the order the payload's
    // filtered `options` array ends up in — no re-indexing needed.
    setFormError(null);
    mutation.mutate(values);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit question" : "Add question"}</DialogTitle>
          <DialogDescription>2 to 6 options. Click the circle to mark the correct one.</DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="text"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Question</FormLabel>
                  <FormControl>
                    <textarea {...field} rows={2} className={FIELD_CLASS} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div>
              <FormLabel>Options</FormLabel>
              <div className="mt-2 space-y-2">
                {fields.map((field, index) => {
                  const filledPosition = filled.findIndex((o) => o.originalIndex === index);
                  const isCorrect = filledPosition !== -1 && filledPosition === correctIndex;
                  return (
                    <div key={field.id} className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label={isCorrect ? "Correct option" : "Mark as correct"}
                        disabled={filledPosition === -1}
                        onClick={() => form.setValue("correctIndex", filledPosition, { shouldValidate: true })}
                        className={cn(
                          "flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border transition-colors disabled:opacity-30",
                          isCorrect ? "border-emerald-500 bg-emerald-50 text-emerald-600" : "border-input text-muted-foreground hover:border-primary/40"
                        )}
                      >
                        {isCorrect ? <CheckCircle2 className="h-5 w-5" /> : <Circle className="h-5 w-5" />}
                      </button>
                      <input
                        {...form.register(`options.${index}.value` as const)}
                        aria-label={`Option ${index + 1}`}
                        placeholder={`Option ${index + 1}`}
                        className={cn(FIELD_CLASS, "h-10")}
                      />
                      {fields.length > 2 && (
                        <button
                          type="button"
                          aria-label="Remove option"
                          onClick={() => remove(index)}
                          className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
              {fields.length < 6 && (
                <button
                  type="button"
                  onClick={() => append({ value: "" })}
                  className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary hover:text-secondary"
                >
                  <Plus className="h-4 w-4" />
                  Add option
                </button>
              )}
              {form.formState.errors.options && (
                <p className="mt-1 text-sm text-destructive">{form.formState.errors.options.message}</p>
              )}
              {form.formState.errors.correctIndex && (
                <p className="mt-1 text-sm text-destructive">{form.formState.errors.correctIndex.message}</p>
              )}
            </div>

            <FormField
              control={form.control}
              name="explanation"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Explanation (optional)</FormLabel>
                  <FormControl>
                    <textarea {...field} rows={2} className={FIELD_CLASS} placeholder="Shown to students only if the assessment reveals explanations" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {formError && (
              <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {formError}
              </p>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? "Saving…" : isEdit ? "Save changes" : "Add question"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
