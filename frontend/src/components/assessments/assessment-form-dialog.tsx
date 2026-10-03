"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createAssessment, updateAssessment, type AssessmentSummary } from "@/lib/api/assessments";
import { listTrainings } from "@/lib/api/trainings";
import { ApiError } from "@/lib/api/client";
import { assessmentFormSchema, type AssessmentFormValues } from "@/lib/validation/assessments";
import { LEVEL_LABEL } from "@/lib/training-level";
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
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const FIELD_CLASS =
  "h-10 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

interface AssessmentFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  assessment?: AssessmentSummary;
}

export function AssessmentFormDialog({ open, onOpenChange, assessment }: AssessmentFormDialogProps) {
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const isEdit = !!assessment;

  const { data: trainingsData } = useQuery({ queryKey: ["trainings"], queryFn: () => listTrainings() });
  const trainings = trainingsData?.trainings ?? [];

  const form = useForm<AssessmentFormValues>({
    resolver: zodResolver(assessmentFormSchema),
    defaultValues: {
      title: "",
      scope: "training",
      trainingId: "",
      level: undefined,
      passMark: 60,
      durationMinutes: 30,
      showExplanations: false,
      isActive: true,
    },
  });

  useEffect(() => {
    if (!open) return;
    if (assessment) {
      form.reset({
        title: assessment.title,
        scope: assessment.trainingId ? "training" : "level",
        trainingId: assessment.trainingId ?? "",
        level: assessment.level ?? undefined,
        passMark: assessment.passMark,
        durationMinutes: assessment.durationMinutes,
        showExplanations: assessment.showExplanations,
        isActive: assessment.isActive,
      });
    } else {
      form.reset({
        title: "",
        scope: "training",
        trainingId: "",
        level: undefined,
        passMark: 60,
        durationMinutes: 30,
        showExplanations: false,
        isActive: true,
      });
    }
    setFormError(null);
  }, [open, assessment, form]);

  const scope = form.watch("scope");

  const mutation = useMutation({
    mutationFn: (values: AssessmentFormValues) => {
      const payload = {
        title: values.title,
        trainingId: values.scope === "training" ? values.trainingId! : null,
        level: values.scope === "level" ? values.level! : null,
        passMark: values.passMark,
        durationMinutes: values.durationMinutes,
        showExplanations: values.showExplanations,
        isActive: values.isActive,
      };
      return isEdit ? updateAssessment(assessment.id, payload) : createAssessment(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assessments"] });
      onOpenChange(false);
    },
    onError: (err) => setFormError(err instanceof ApiError ? err.message : "Something went wrong. Please try again."),
  });

  function onSubmit(values: AssessmentFormValues) {
    setFormError(null);
    mutation.mutate(values);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit assessment" : "Create assessment"}</DialogTitle>
          <DialogDescription>
            An assessment matches a specific training first, or a whole level if no training-specific one exists.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div>
              <FormLabel>Applies to</FormLabel>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {(["training", "level"] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => form.setValue("scope", opt, { shouldValidate: true })}
                    className={cn(
                      "rounded-md border px-3 py-2 text-sm font-medium transition-colors",
                      scope === opt
                        ? "border-primary bg-primary/5 text-primary"
                        : "border-input text-muted-foreground hover:border-primary/40"
                    )}
                  >
                    {opt === "training" ? "A specific training" : "A whole level"}
                  </button>
                ))}
              </div>
            </div>

            {scope === "training" ? (
              <FormField
                control={form.control}
                name="trainingId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Training</FormLabel>
                    <FormControl>
                      <select {...field} className={FIELD_CLASS}>
                        <option value="" disabled>
                          Select a training
                        </option>
                        {trainings.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.title}
                          </option>
                        ))}
                      </select>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ) : (
              <FormField
                control={form.control}
                name="level"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Level</FormLabel>
                    <FormControl>
                      <select {...field} value={field.value ?? ""} className={FIELD_CLASS}>
                        <option value="" disabled>
                          Select a level
                        </option>
                        {(Object.keys(LEVEL_LABEL) as (keyof typeof LEVEL_LABEL)[]).map((l) => (
                          <option key={l} value={l}>
                            {LEVEL_LABEL[l]}
                          </option>
                        ))}
                      </select>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="passMark"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Pass mark (%)</FormLabel>
                    <FormControl>
                      <Input type="number" min={0} max={100} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="durationMinutes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Duration (minutes)</FormLabel>
                    <FormControl>
                      <Input type="number" min={1} max={480} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="space-y-2 rounded-lg border border-border p-3">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" {...form.register("showExplanations")} className="h-4 w-4 rounded border-input" />
                Show explanations to students after they submit
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" {...form.register("isActive")} className="h-4 w-4 rounded border-input" />
                Active (students can be matched to this assessment)
              </label>
            </div>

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
                {mutation.isPending ? "Saving…" : isEdit ? "Save changes" : "Create assessment"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
