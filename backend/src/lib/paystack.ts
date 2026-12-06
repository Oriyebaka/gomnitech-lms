import { env } from "./env";
import { AppError } from "./errors";

// Thin wrapper over Paystack's REST API via plain fetch (Node 18+ has it
// built in) rather than their SDK — avoids a dependency for two endpoints.
// Hosted-checkout ("Standard") integration: we only ever need the secret key
// server-side; the browser is redirected to authorization_url and never
// touches a Paystack key directly.
const PAYSTACK_BASE = "https://api.paystack.co";

function requireSecretKey(): string {
  if (!env.PAYSTACK_SECRET_KEY) {
    throw new AppError(
      503,
      "PAYSTACK_NOT_CONFIGURED",
      "Payments are not configured yet. Set PAYSTACK_SECRET_KEY and try again shortly."
    );
  }
  return env.PAYSTACK_SECRET_KEY;
}

interface InitializeResponse {
  status: boolean;
  message: string;
  data: { authorization_url: string; access_code: string; reference: string };
}

export async function initializeTransaction(input: {
  email: string;
  amountKobo: number;
  reference: string;
  callbackUrl: string;
  metadata: Record<string, unknown>;
}) {
  const res = await fetch(`${PAYSTACK_BASE}/transaction/initialize`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${requireSecretKey()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: input.email,
      amount: input.amountKobo,
      reference: input.reference,
      callback_url: input.callbackUrl,
      metadata: input.metadata,
    }),
  });

  const json = (await res.json()) as InitializeResponse;
  if (!res.ok || !json.status) {
    throw new AppError(502, "PAYSTACK_ERROR", json.message || "Could not start payment. Please try again.");
  }
  return json.data;
}

export interface PaystackTransaction {
  status: "success" | "failed" | "abandoned" | string;
  reference: string;
  amount: number;
  currency: string;
  paid_at: string | null;
  customer: { email: string };
  metadata: Record<string, unknown> | null;
}

interface VerifyResponse {
  status: boolean;
  message: string;
  data: PaystackTransaction;
}

export async function verifyTransaction(reference: string): Promise<PaystackTransaction> {
  const res = await fetch(`${PAYSTACK_BASE}/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${requireSecretKey()}` }, 
  });

  const json = (await res.json()) as VerifyResponse;
  if (!res.ok || !json.status) {
    throw new AppError(502, "PAYSTACK_ERROR", json.message || "Could not verify this payment.");
  }
  return json.data;
}
