import crypto from "node:crypto";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../lib/errors";
import { env } from "../../lib/env";
import { initializeTransaction } from "../../lib/paystack";
import { getRegistrationByToken } from "../registrations/registrations.service";
import type { InitializePaymentInput } from "./payments.schema";

/**
 * Starts the Paystack transaction for an already-submitted registration. The
 * form is free and comes first; this is the step that filters applicants
 * (CLAUDE.md section 9a), and it is only reachable with the emailed token.
 */
export async function startRegistrationPayment(input: InitializePaymentInput) {
  const registration = await getRegistrationByToken(input.token);

  if (registration.consumedAt) {
    throw new AppError(409, "ALREADY_COMPLETED", "This registration is already complete — log in instead");
  }
  if (registration.paidAt) {
    throw new AppError(409, "ALREADY_PAID", "This registration is already paid for");
  }
  // Opening the emailed link verifies the address, so this should always be set
  // by the time the Pay button exists. If it isn't, the token came from
  // somewhere other than the email.
  if (!registration.emailVerifiedAt) {
    throw new AppError(403, "EMAIL_NOT_VERIFIED", "Open the link in your email first to confirm your address");
  }
  if (!registration.training.isActive || registration.training.archivedAt) {
    throw new AppError(404, "NOT_FOUND", "This training is no longer open for applications");
  }

  // Prefixed so a Paystack dashboard search can tell these apart from any
  // other integration that might use the same account later.
  const reference = `gs-reg-${crypto.randomBytes(10).toString("hex")}`;

  const data = await initializeTransaction({
    email: registration.email,
    amountKobo: Math.round(env.REGISTRATION_FEE_NGN * 100),
    reference,
    callbackUrl: `${env.FRONTEND_URL}/create-account?reference=${reference}`,
    // registrationId is the load-bearing one: the callback resolves the
    // registration from it, which stays correct even if the applicant clicked
    // Pay more than once. The rest is for the Paystack dashboard's benefit.
    metadata: {
      registrationId: registration.id,
      name: registration.name,
      trainingId: registration.trainingId,
      trainingTitle: registration.training.title,
      levelSelected: registration.levelSelected,
    },
  });

  await prisma.registration.update({
    where: { id: registration.id },
    data: { paymentReference: data.reference },
  });

  return { authorizationUrl: data.authorization_url, reference: data.reference };
}

/** Public, so the apply page can advertise the real fee instead of a hard-coded one. */
export function registrationFee() {
  return { feeNgn: env.REGISTRATION_FEE_NGN };
}
