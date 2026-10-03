"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createTraining, updateTraining, type Training } from "@/lib/api/trainings";
import { ApiError } from "@/lib/api/client";
import { trainingFormSchema, type TrainingFormValues } from "@/lib/validation/trainings";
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

const FIELD_CLASS =
  "h-10 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";
const TEXTAREA_CLASS =
  "w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

interface TrainingFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  training?: Training;
}

const EMPTY: TrainingFormValues = {
  title: "",
  description: "",
  level: "BEGINNER",
  coverImage: "",
  startDate: "",
  capacity: "",
  isActive: true,
};

export function TrainingFormDialog({ open, onOpenChange, training }: TrainingFormDialogProps) {
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const isEdit = !!training;

  const form = useForm<TrainingFormValues>({
    resolver: zodResolver(trainingFormSchema),
    defaultValues: EMPTY,
  });

  useEffect(() => {
    if (!open) return;
    if (training) {
      form.reset({
        title: training.title,
        description: training.description,
        level: training.level,
        coverImage: training.coverImage ?? "",
        startDate: training.startDate ? training.startDate.slice(0, 10) : "",
        capacity: training.capacity ?? "",
        isActive: training.isActive,
      });
    } else {
      form.reset(EMPTY);
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFormError(null);
  }, [open, training, form]);

  const mutation = useMutation({
    mutationFn: (values: TrainingFormValues) => {
      const payload = {
        title: values.title,
        description: values.description,
        level: values.level,
        coverImage: values.coverImage || undefined,
        startDate: values.startDate || undefined,
        capacity: values.capacity === "" ? undefined : values.capacity,
        isActive: values.isActive,
      };
      return isEdit ? updateTraining(training.id, payload) : createTraining(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["trainings"] });
      onOpenChange(false);
    },
    onError: (err) => setFormError(err instanceof ApiError ? err.message : "Something went wrong. Please try again."),
  });

  function onSubmit(values: TrainingFormValues) {
    setFormError(null);
    mutation.mutate(values);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit training" : "Create training"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "The slug stays the same so existing links keep working."
              : "A URL-friendly slug is generated from the title automatically."}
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

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <textarea {...field} rows={4} className={TEXTAREA_CLASS} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="level"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Level</FormLabel>
                  <FormControl>
                    <select {...field} className={FIELD_CLASS}>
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

            <FormField
              control={form.control}
              name="coverImage"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Cover image path (optional)</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="/assets/images/trainings/example.jpg" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="startDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Start date (optional)</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="capacity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Capacity (optional)</FormLabel>
                    <FormControl>
                      <Input type="number" min={1} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <label className="flex items-center gap-2 rounded-lg border border-border p-3 text-sm">
              <input type="checkbox" {...form.register("isActive")} className="h-4 w-4 rounded border-input" />
              Active (visible on the public site and open for applications)
            </label>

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
                {mutation.isPending ? "Saving…" : isEdit ? "Save changes" : "Create training"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
