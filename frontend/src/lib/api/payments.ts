import { api } from "./client";
import type { Level } from "./trainings";

export interface InitializePaymentInput {
  name: string;
  email: string;
  phone: string;
  trainingId: string;
  levelSelected: Level;
}

export function initializePayment(input: InitializePaymentInput) {
  return api.post<{ authorizationUrl: string; reference: string }>("/api/payments/initialize", input);
}

export interface PaymentStatus {
  status: string;
  paid: boolean;
  alreadyRegistered: boolean;
  amount: number;
  currency: string;
  email: string | null;
  name: string | null;
  phone: string | null;
  trainingId: string | null;
  trainingTitle: string | null;
  levelSelected: Level | null;
}

export function verifyPayment(reference: string) {
  return api.get<PaymentStatus>(`/api/payments/verify/${encodeURIComponent(reference)}`);
}
