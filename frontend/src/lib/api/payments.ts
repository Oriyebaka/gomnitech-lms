import { api } from "./client";

/**
 * Starts the Paystack transaction for a registration an admin has selected
 * and whose email has been confirmed by opening the link. The emailed token is the only input — the
 * applicant's details come off the stored registration server-side.
 */
export function initializePayment(token: string) {
  return api.post<{ authorizationUrl: string; reference: string }>("/api/payments/initialize", { token });
}
