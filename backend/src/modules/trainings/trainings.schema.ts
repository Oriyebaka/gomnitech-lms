import { z } from "zod";

export const listTrainingsQuerySchema = z.object({
  level: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).optional(),
});

export type ListTrainingsQuery = z.infer<typeof listTrainingsQuerySchema>;
