import { api } from "./client";

/**
 * Starts the Paystack transaction for a registration that has already been
 * submitted and email-verified. The emailed token is the only input — the
 * applicant's details come off the stored registration server-side.
 */
export function initializePayment(token: string) {
  return api.post<{ authorizationUrl: string; reference: string }>("/api/payments/initialize", { token });
}

/** Public, so the apply page shows the configured fee rather than a hard-coded one. */
export function getRegistrationFee() {
  return api.get<{ feeNgn: number }>("/api/payments/fee");
}
