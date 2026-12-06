import { api } from "./client";
import type { AuthUser } from "@/lib/store/auth-store";

export interface SubmitRegistrationInput {
  reference: string;
  hasInternetAccess: boolean;
  hasPC: boolean;
  motivation: string;
}

export function submitRegistration(input: SubmitRegistrationInput) {
  return api.post<{ email: string; hasExistingAccount: boolean }>("/api/registrations", input);
}

export function redeemInvite(input: { token: string; password: string }) {
  return api.post<{ token: string; user: AuthUser }>("/api/registrations/redeem", input);
}
