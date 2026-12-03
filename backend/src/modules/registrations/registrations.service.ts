import crypto from "node:crypto";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../lib/errors";
import { hashPassword } from "../../lib/password";
import { signToken } from "../../lib/jwt";
import { verifyTransaction } from "../../lib/paystack";
import { appendRegistrationRow } from "../../lib/sheets";
import { sendRegistrationInviteEmail } from "./registrations.emails";
import { sendApplicationReceivedEmail } from "../applications/applications.emails";
import type { SubmitRegistrationInput, RedeemInviteInput } from "./registrations.schema";
import type { Level, User } from "@prisma/client";

const INVITE_TTL_MS = 72 * 60 * 60 * 1000; // 72 hours to verify email and set a password

interface PaymentMetadata {
  name?: string;
  phone?: string;
  trainingId?: string;
  levelSelected?: Level;
}

function toPublicUser(user: User) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt,
  };
}

/**
 * Entry point for the public registration form, reached only after a
 * successful Paystack payment. Re-verifies the payment server-side (never
 * trusts the reference alone) and writes the form's content to Google
 * Sheets — the sheet, not MongoDB, is the record of what was submitted; see
 * CLAUDE.md section 9.
 *
 * Branches on whether the paying email already has an account:
 *  - New email: create a RegistrationInvite and email a one-time link that
 *    both verifies the address and lets them set a password. The Application
 *    row is created only once that link is redeemed (there is no userId yet).
 *  - Existing account (e.g. applying to a second training): no new account
 *    is needed, so the Application is created immediately and a normal
 *    "application received" email is sent instead of an invite.
 */
export async function submitRegistration(input: SubmitRegistrationInput) {
  const payment = await verifyTransaction(input.reference);
  if (payment.status !== "success") {
    throw new AppError(402, "PAYMENT_NOT_CONFIRMED", "We couldn't confirm your payment for this reference");
  }

  const meta = (payment.metadata ?? {}) as PaymentMetadata;
  if (!meta.name || !meta.trainingId || !meta.levelSelected) {
    throw new AppError(400, "INVALID_PAYMENT_METADATA", "This payment reference is missing registration details");
  }

  const training = await prisma.training.findFirst({ where: { id: meta.trainingId, archivedAt: null } });
  if (!training) throw new AppError(404, "NOT_FOUND", "This training is no longer available");

  const alreadyUsed = await prisma.registrationInvite.findUnique({ where: { paymentReference: input.reference } });
  if (alreadyUsed) {
    throw new AppError(409, "ALREADY_REGISTERED", "This payment has already been used to register");
  }
  const existingApplicationForPayment = await prisma.application.findFirst({
    where: { paymentReference: input.reference, archivedAt: null },
  });
  if (existingApplicationForPayment) {
    throw new AppError(409, "ALREADY_REGISTERED", "This payment has already been used to register");
  }

  const email = payment.customer.email;
  const existingUser = await prisma.user.findUnique({ where: { email } });

  if (existingUser) {
    if (existingUser.archivedAt || !existingUser.isActive) {
      throw new AppError(403, "ACCOUNT_DEACTIVATED", "This account has been deactivated. Please contact support.");
    }

    const duplicateApplication = await prisma.application.findFirst({
      where: { userId: existingUser.id, trainingId: training.id, archivedAt: null, status: { not: "REJECTED" } },
    });
    if (duplicateApplication) {
      throw new AppError(409, "ALREADY_APPLIED", "You already have an application for this training");
    }

    await appendRegistrationRow(buildSheetRow(input, meta, email, training.title, payment));

    const application = await prisma.application.create({
      data: {
        userId: existingUser.id,
        trainingId: training.id,
        levelSelected: meta.levelSelected,
        motivation: null,
        status: "PENDING",
        reviewedById: null,
        reviewNote: null,
        paymentReference: input.reference,
        archivedAt: null,
      },
      include: { training: { select: { title: true } } },
    });

    try {
      await sendApplicationReceivedEmail({ name: existingUser.name, email: existingUser.email }, application.training.title);
    } catch (err) {
      console.error("[registrations] confirmation email failed", err);
    }

    return { email: existingUser.email, hasExistingAccount: true };
  }

  await appendRegistrationRow(buildSheetRow(input, meta, email, training.title, payment));

  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");

  await prisma.registrationInvite.create({
    data: {
      name: meta.name,
      email,
      phone: meta.phone ?? null,
      trainingId: training.id,
      levelSelected: meta.levelSelected,
      paymentReference: input.reference,
      tokenHash,
      expiresAt: new Date(Date.now() + INVITE_TTL_MS),
      consumedAt: null,
      archivedAt: null,
    },
  });

  await sendRegistrationInviteEmail({ name: meta.name, email }, rawToken, training.title);

  return { email, hasExistingAccount: false };
}

function buildSheetRow(
  input: SubmitRegistrationInput,
  meta: PaymentMetadata,
  email: string,
  trainingTitle: string,
  payment: { amount: number; currency: string }
): (string | number)[] {
  return [
    new Date().toISOString(),
    meta.name ?? "",
    email,
    meta.phone ?? "",
    trainingTitle,
    meta.levelSelected ?? "",
    input.hasInternetAccess ? "Yes" : "No",
    input.hasPC ? "Yes" : "No",
    input.motivation,
    input.reference,
    `${(payment.amount / 100).toLocaleString()} ${payment.currency}`,
  ];
}

export async function redeemInvite(input: RedeemInviteInput) {
  const tokenHash = crypto.createHash("sha256").update(input.token).digest("hex");
  const invite = await prisma.registrationInvite.findUnique({ where: { tokenHash } });

  if (!invite || invite.archivedAt || invite.consumedAt || invite.expiresAt < new Date()) {
    throw new AppError(400, "INVALID_INVITE", "This signup link is invalid or has expired");
  }

  const existingUser = await prisma.user.findUnique({ where: { email: invite.email } });
  if (existingUser) {
    // Shouldn't normally happen (submitRegistration branches on this already),
    // but the invite could outlive a user created through some other path.
    throw new AppError(409, "EMAIL_IN_USE", "An account with this email already exists — log in instead");
  }

  const passwordHash = await hashPassword(input.password);

  const user = await prisma.user.create({
    data: {
      name: invite.name,
      email: invite.email,
      phone: invite.phone,
      passwordHash,
      role: "STUDENT",
      isActive: true,
      lastLoginAt: null,
      passwordResetTokenHash: null,
      passwordResetExpiresAt: null,
      archivedAt: null,
    },
  });

  const application = await prisma.application.create({
    data: {
      userId: user.id,
      trainingId: invite.trainingId,
      levelSelected: invite.levelSelected,
      motivation: null,
      status: "PENDING",
      reviewedById: null,
      reviewNote: null,
      paymentReference: invite.paymentReference,
      archivedAt: null,
    },
    include: { training: { select: { title: true } } },
  });

  await prisma.registrationInvite.update({ where: { id: invite.id }, data: { consumedAt: new Date() } });

  try {
    await sendApplicationReceivedEmail({ name: user.name, email: user.email }, application.training.title);
  } catch (err) {
    console.error("[registrations] confirmation email failed", err);
  }

  const token = signToken({ sub: user.id });
  return { token, user: toPublicUser(user) };
}
