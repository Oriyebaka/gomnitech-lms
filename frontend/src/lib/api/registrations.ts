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

/** The free, public form. Sends no email — an admin selects applicants by hand. */
export function submitRegistration(input: SubmitRegistrationInput) {
  return api.post<{ email: string; alreadyPaid: boolean }>("/api/registrations", input);
}

export interface VerifiedRegistration {
  name: string;
  email: string;
  trainingTitle: string;
  levelSelected: Level;
  paid: boolean;
  paymentReference: string | null;
  completed: boolean;
}

/** Opening the selection email's link verifies the address and unlocks payment. */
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

// --- Admin: the manual selection step -------------------------------------

export interface AdminRegistration {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  training: { id: string; title: string };
  levelSelected: Level;
  selectedAt: string | null;
  emailVerifiedAt: string | null;
  paidAt: string | null;
  consumedAt: string | null;
  createdAt: string;
}

export interface ListRegistrationsParams {
  q?: string;
  trainingId?: string;
  status?: "SUBMITTED" | "SELECTED" | "PAID";
  page?: number;
  pageSize?: number;
}

export function listRegistrations(params: ListRegistrationsParams = {}) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  const qs = search.toString();
  return api.get<{ items: AdminRegistration[]; total: number; page: number; pageSize: number }>(
    `/api/registrations${qs ? `?${qs}` : ""}`
  );
}

/** Issues the payment link and emails the congratulations message. */
export function selectRegistration(id: string) {
  return api.post<{ id: string; email: string; selectedAt: string; emailSent: boolean }>(
    `/api/registrations/${id}/select`
  );
}
