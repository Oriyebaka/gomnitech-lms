import { z } from "zod";

export const submitRegistrationSchema = z.object({
  reference: z.string().min(1),
  hasInternetAccess: z.boolean(),
  hasPC: z.boolean(),
  motivation: z.string().trim().min(20, "Tell us a bit more — at least 20 characters").max(2000),
});

export const redeemInviteSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(8).max(72),
});

export type SubmitRegistrationInput = z.infer<typeof submitRegistrationSchema>;
export type RedeemInviteInput = z.infer<typeof redeemInviteSchema>;
