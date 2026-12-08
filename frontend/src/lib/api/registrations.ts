import { api } from "./client";
import type { AuthUser } from "@/lib/store/auth-store";
import type { Level } from "./trainings";

export interface SubmitRegistrationInput {
  name: string;
  email: string;
  phone: string;
  trainingId: string;
  levelSelected: Level;
  hasInternetAccess: boolean;
  hasPC: boolean;
  motivation: string;
}

/** Step 1 — the free form. Returns the email we sent the verify-and-pay link to. */
export function submitRegistration(input: SubmitRegistrationInput) {
  return api.post<{ email: string; alreadyPaid: boolean }>("/api/registrations", input);
}

export interface VerifiedRegistration {
  name: string;
  email: string;
  trainingTitle: string;
  levelSelected: Level;
  feeNgn: number;
  paid: boolean;
  paymentReference: string | null;
  completed: boolean;
}

/** Step 2 — opening the emailed link verifies the address and unlocks payment. */
export function verifyRegistration(token: string) {
  return api.post<VerifiedRegistration>("/api/registrations/verify", { token });
}

export interface RegistrationStatus {
  status: string;
  paid: boolean;
  amount: number;
  currency: string;
  name: string;
  email: string;
  trainingTitle: string;
  /** False when the paying email already has an account — no password step needed. */
  needsPassword: boolean;
  alreadyCompleted: boolean;
}

/** Step 3 — back from Paystack. Read-only; creates nothing. */
export function registrationStatus(reference: string) {
  return api.get<RegistrationStatus>(`/api/registrations/status/${encodeURIComponent(reference)}`);
}

export interface CompleteRegistrationResult {
  hasExistingAccount: boolean;
  email?: string;
  token?: string;
  user?: AuthUser;
}

/** Step 4 — creates the account (if needed) and the PENDING application. */
export function completeRegistration(input: { reference: string; password?: string }) {
  return api.post<CompleteRegistrationResult>("/api/registrations/complete", input);
}
