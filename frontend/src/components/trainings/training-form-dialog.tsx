"use client";

import { useEffect, useRef, useState } from "react";
import NextImage from "next/image";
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
import { ImageUp, Loader2, X } from "lucide-react";
import { uploadImage, MAX_IMAGE_BYTES } from "@/lib/api/media";
import { mediaSrc } from "@/lib/media";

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
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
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
    setUploadError(null);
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
                  <FormLabel>Cover image (optional)</FormLabel>
                  <FormControl>
                    <div className="space-y-3">
                      {field.value ? (
                        <div className="relative h-40 w-full overflow-hidden rounded-xl border border-input bg-surface">
                          <NextImage
                            src={mediaSrc(field.value)}
                            alt="Cover preview"
                            fill
                            sizes="(max-width: 640px) 100vw, 460px"
                            className="object-cover"
                            unoptimized
                          />
                          <button
                            type="button"
                            onClick={() => {
                              field.onChange("");
                              setUploadError(null);
                            }}
                            className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-ink/70 text-white transition hover:bg-ink"
                            aria-label="Remove cover image"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={uploading}
                          className="flex h-40 w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-input bg-surface text-sm text-muted-foreground transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {uploading ? (
                            <>
                              <Loader2 className="h-6 w-6 animate-spin" />
                              Uploading…
                            </>
                          ) : (
                            <>
                              <ImageUp className="h-6 w-6" />
                              <span className="font-medium">Click to upload a cover image</span>
                              <span className="text-xs">JPG, PNG, WebP, AVIF or GIF — up to 2MB</span>
                            </>
                          )}
                        </button>
                      )}

                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          // Clear immediately, so picking the same file twice
                          // after a failure still fires a change event.
                          e.target.value = "";
                          if (!file) return;

                          setUploadError(null);
                          if (file.size > MAX_IMAGE_BYTES) {
                            setUploadError("That image is larger than 2MB. Please choose a smaller one.");
                            return;
                          }

                          setUploading(true);
                          try {
                            const uploaded = await uploadImage(file);
                            field.onChange(uploaded.path);
                          } catch (err) {
                            setUploadError(
                              err instanceof ApiError ? err.message : "Could not upload that image. Please try again."
                            );
                          } finally {
                            setUploading(false);
                          }
                        }}
                      />

                      {uploadError && (
                        <p role="alert" className="text-sm text-destructive">
                          {uploadError}
                        </p>
                      )}
                    </div>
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
