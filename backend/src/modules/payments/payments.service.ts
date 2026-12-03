import crypto from "node:crypto";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../lib/errors";
import { env } from "../../lib/env";
import { initializeTransaction, verifyTransaction } from "../../lib/paystack";
import type { InitializePaymentInput } from "./payments.schema";

export async function startRegistrationPayment(input: InitializePaymentInput) {
  const training = await prisma.training.findFirst({
    where: { id: input.trainingId, isActive: true, archivedAt: null },
  });
  if (!training) throw new AppError(404, "NOT_FOUND", "This training is not open for applications");

  // Prefixed so a Paystack dashboard search can tell these apart from any
  // other integration that might use the same account later.
  const reference = `gs-reg-${crypto.randomBytes(10).toString("hex")}`;

  const data = await initializeTransaction({
    email: input.email,
    amountKobo: Math.round(env.REGISTRATION_FEE_NGN * 100),
    reference,
    callbackUrl: `${env.FRONTEND_URL}/apply/register?reference=${reference}`,
    // Carried through Paystack and read back on verify — this is how the
    // registration-form step (which never re-asks for these) gets them.
    metadata: {
      name: input.name,
      phone: input.phone,
      trainingId: input.trainingId,
      levelSelected: input.levelSelected,
    },
  });

  return { authorizationUrl: data.authorization_url, reference: data.reference };
}

interface PaymentMetadata {
  name?: string;
  phone?: string;
  trainingId?: string;
  levelSelected?: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
}

export async function checkPayment(reference: string) {
  const transaction = await verifyTransaction(reference);
  const alreadyUsed = await prisma.registrationInvite.findUnique({ where: { paymentReference: reference } });
  const metadata = (transaction.metadata ?? {}) as PaymentMetadata;

  let trainingTitle: string | null = null;
  if (metadata.trainingId) {
    const training = await prisma.training.findFirst({ where: { id: metadata.trainingId, archivedAt: null } });
    trainingTitle = training?.title ?? null;
  }

  return {
    status: transaction.status,
    paid: transaction.status === "success",
    alreadyRegistered: Boolean(alreadyUsed),
    amount: transaction.amount,
    currency: transaction.currency,
    email: transaction.customer?.email ?? null,
    name: metadata.name ?? null,
    phone: metadata.phone ?? null,
    trainingId: metadata.trainingId ?? null,
    trainingTitle,
    levelSelected: metadata.levelSelected ?? null,
  };
}
