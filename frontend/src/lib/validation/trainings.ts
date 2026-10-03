import { z } from "zod";

export const trainingFormSchema = z.object({
  title: z.string().trim().min(2, "Title is required").max(200),
  description: z.string().trim().min(1, "Description is required").max(5000),
  level: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]),
  coverImage: z.string().trim().max(500).optional().or(z.literal("")),
  startDate: z.string().optional().or(z.literal("")),
  capacity: z.coerce.number().int().min(1, "At least 1").max(10000).optional().or(z.literal("")),
  isActive: z.boolean(),
});

export type TrainingFormValues = z.infer<typeof trainingFormSchema>;
