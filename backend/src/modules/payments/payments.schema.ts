import { z } from "zod";

const OBJECT_ID = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const initializePaymentSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email(),
  phone: z.string().trim().min(7).max(20),
  trainingId: OBJECT_ID,
  levelSelected: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]),
});

export type InitializePaymentInput = z.infer<typeof initializePaymentSchema>;
