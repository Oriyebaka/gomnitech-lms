import crypto from "node:crypto";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../lib/errors";
import { hashPassword } from "../../lib/password";
import { signToken } from "../../lib/jwt";
import { verifyTransaction, type PaystackTransaction } from "../../lib/paystack";
import { appendRegistrationRow, markRowPaid } from "../../lib/sheets";
import { sendSelectionEmail, sendFinishAccountSetupEmail } from "./registrations.emails";
import { isMailConfigured } from "../../lib/mailer";
import { sendApplicationReceivedEmail } from "../applications/applications.emails";
import type {
  SubmitRegistrationInput,
  VerifyRegistrationInput,
  CompleteRegistrationInput,
  ListRegistrationsQuery,
} from "./registrations.schema";
import type { Registration, Training, User } from "@prisma/client";

// Long, because this link is the only route to the payment step — a short
// expiry would strand someone who needs a few days to find the fee, which is
// exactly the person this programme is for. Re-submitting the form issues a
// fresh link anyway.
const REGISTRATION_TTL_DAYS = 30;
const REGISTRATION_TTL_MS = REGISTRATION_TTL_DAYS * 24 * 60 * 60 * 1000;

function hashToken(rawToken: string) {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

function newToken() {
  const rawToken = crypto.randomBytes(32).toString("hex");
  return { rawToken, tokenHash: hashToken(rawToken) };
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

/** Rejects a deactivated/archived account rather than quietly enrolling it. */
function assertUsableAccount(user: User) {
  if (user.archivedAt || !user.isActive) {
    throw new AppError(403, "ACCOUNT_DEACTIVATED", "This account has been deactivated. Please contact support.");
  }
}

/**
 * One live application per user per training — a REJECTED one doesn't count,
 * so they may reapply (CLAUDE.md section 6). Checked at form-submit time for a
 * fast failure, and again at completion because the two are minutes apart.
 */
async function assertNoLiveApplication(userId: string, trainingId: string) {
  const duplicate = await prisma.application.findFirst({
    where: { userId, trainingId, archivedAt: null, status: { not: "REJECTED" } },
  });
  if (duplicate) {
    throw new AppError(409, "ALREADY_APPLIED", "You already have an application for this training");
  }
}

/**
 * Step 1 — the free, public registration form. Takes everybody: the row goes
 * to Google Sheets and a Registration row is created, and that is all that
 * happens. No email, no payment link, no mention of a fee — an admin selects
 * manually first (CLAUDE.md section 9a). The applicant is told on-screen that
 * their registration is in and that we will be in touch.
 */
export async function submitRegistration(input: SubmitRegistrationInput) {
  const training = await prisma.training.findFirst({
    where: { id: input.trainingId, isActive: true, archivedAt: null },
  });
  if (!training) throw new AppError(404, "NOT_FOUND", "This training is not open for applications");

  const existingUser = await prisma.user.findUnique({ where: { email: input.email } });
  if (existingUser) {
    assertUsableAccount(existingUser);
    await assertNoLiveApplication(existingUser.id, training.id);
  }

  // Every submission is appended, so the sheet stays an append-only log of what
  // people actually sent. A re-submission just re-points the Registration at
  // the newest row.
  const sheetRowNumber = await appendRegistrationRow(buildSheetRow(input, training.title));

  // Reuse any unfinished registration for this email + training instead of
  // piling up rows the admin would have to pick between.
  const existing = await prisma.registration.findFirst({
    where: { email: input.email, trainingId: training.id, archivedAt: null, consumedAt: null },
    orderBy: { createdAt: "desc" },
  });

  const registration = existing
    ? await prisma.registration.update({
        where: { id: existing.id },
        data: {
          name: input.name,
          phone: input.phone,
          levelSelected: input.levelSelected,
          sheetRowNumber,
        },
      })
    : await prisma.registration.create({
        data: {
          name: input.name,
          email: input.email,
          phone: input.phone,
          trainingId: training.id,
          levelSelected: input.levelSelected,
          tokenHash: null,
          expiresAt: null,
          selectedAt: null,
          selectedById: null,
          emailVerifiedAt: null,
          paymentReference: null,
          paidAt: null,
          consumedAt: null,
          sheetRowNumber,
          archivedAt: null,
        },
      });

  // Already selected and paid, but they never finished setting up an account:
  // nudge them back to the password step rather than leaving them stuck.
  if (registration.paidAt && registration.paymentReference) {
    await sendFinishAccountSetupEmail(
      { name: registration.name, email: registration.email },
      registration.paymentReference,
      training.title
    );
    return { email: registration.email, alreadyPaid: true };
  }

  return { email: registration.email, alreadyPaid: false };
}

/** Staff list of everyone who submitted the form, for the manual selection step. */
export async function listRegistrations(query: ListRegistrationsQuery) {
  const where = {
    archivedAt: null,
    ...(query.trainingId ? { trainingId: query.trainingId } : {}),
    ...(query.status === "SUBMITTED" ? { selectedAt: null } : {}),
    ...(query.status === "SELECTED" ? { selectedAt: { not: null }, paidAt: null } : {}),
    ...(query.status === "PAID" ? { paidAt: { not: null } } : {}),
    ...(query.q
      ? {
          OR: [
            { name: { contains: query.q, mode: "insensitive" as const } },
            { email: { contains: query.q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.registration.findMany({
      where,
      include: { training: { select: { id: true, title: true } } },
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
    prisma.registration.count({ where }),
  ]);

  // tokenHash is deliberately never returned — it is the payment link's secret.
  return {
    items: items.map((r) => ({
      id: r.id,
      name: r.name,
      email: r.email,
      phone: r.phone,
      training: r.training,
      levelSelected: r.levelSelected,
      selectedAt: r.selectedAt,
      emailVerifiedAt: r.emailVerifiedAt,
      paidAt: r.paidAt,
      consumedAt: r.consumedAt,
      createdAt: r.createdAt,
    })),
    total,
    page: query.page,
    pageSize: query.pageSize,
  };
}

/**
 * The manual selection step. Issues the payment link and emails the
 * congratulations message. Re-selecting someone already selected but not yet
 * paid is allowed and simply re-sends with a fresh token — the obvious thing
 * to want when a message is lost.
 */
export async function selectRegistration(id: string, selectedById: string) {
  const registration = await prisma.registration.findFirst({
    where: { id, archivedAt: null },
    include: { training: true },
  });
  if (!registration) throw new AppError(404, "NOT_FOUND", "Registration not found");
  if (registration.consumedAt) {
    throw new AppError(409, "ALREADY_COMPLETED", "This applicant has already completed registration");
  }
  if (registration.paidAt) {
    throw new AppError(409, "ALREADY_PAID", "This applicant has already paid");
  }

  const { rawToken, tokenHash } = newToken();

  await prisma.registration.update({
    where: { id: registration.id },
    data: {
      tokenHash,
      expiresAt: new Date(Date.now() + REGISTRATION_TTL_MS),
      selectedAt: new Date(),
      selectedById,
    },
  });

  // Unlike the "application received" notice, this email IS the mechanism —
  // if it fails the applicant never learns they were selected, so the failure
  // must surface rather than being logged and swallowed.
  await sendSelectionEmail(
    { name: registration.name, email: registration.email },
    rawToken,
    registration.training.title,
    REGISTRATION_TTL_DAYS
  );

  // With SMTP unset, sendMail logs the message instead of sending it. That is
  // useful locally, but it must not read as a successful send: this email is
  // the only way the applicant learns they were selected, so the admin is told
  // plainly when nothing actually left the building.
  return {
    id: registration.id,
    email: registration.email,
    selectedAt: new Date(),
    emailSent: isMailConfigured(),
  };
}

function buildSheetRow(input: SubmitRegistrationInput, trainingTitle: string): (string | number)[] {
  return [
    new Date().toISOString(),
    input.name,
    input.email,
    input.phone,
    trainingTitle,
    input.levelSelected,
    input.hasInternetAccess ? "Yes" : "No",
    input.hasPC ? "Yes" : "No",
    input.motivation,
    // Payment status / reference / amount — filled in by markRowPaid() if and
    // when they pay. Blank is meaningful here: it means "registered, unpaid".
    "Pending",
    "",
    "",
  ];
}

/**
 * Loads a registration from a raw emailed token, rejecting anything expired,
 * archived or already used. Shared with the payments module, which needs the
 * same lookup to start a transaction.
 */
export async function getRegistrationByToken(rawToken: string): Promise<Registration & { training: Training }> {
  // findFirst, not findUnique: tokenHash is nullable now (it only exists once
  // an admin selects someone), and a nullable field can't carry a unique index
  // on MongoDB without every unselected row colliding on null.
  const registration = await prisma.registration.findFirst({
    where: { tokenHash: hashToken(rawToken) },
    include: { training: true },
  });

  if (!registration || registration.archivedAt || !registration.expiresAt || registration.expiresAt < new Date()) {
    throw new AppError(400, "INVALID_LINK", "This link is invalid or has expired. Please contact us if you think this is a mistake.");
  }
  return registration;
}

/**
 * Step 2 — the link from the selection email. Marks the email verified
 * (opening the link is the proof) and returns what the payment page renders.
 * No amount is returned: the figure is shown by Paystack's own checkout, and
 * nothing on our site quotes a fee.
 */
export async function verifyRegistration(input: VerifyRegistrationInput) {
  const registration = await getRegistrationByToken(input.token);

  if (!registration.emailVerifiedAt) {
    await prisma.registration.update({
      where: { id: registration.id },
      data: { emailVerifiedAt: new Date() },
    });
  }

  return {
    name: registration.name,
    email: registration.email,
    trainingTitle: registration.training.title,
    levelSelected: registration.levelSelected,
    paid: Boolean(registration.paidAt),
    paymentReference: registration.paymentReference,
    completed: Boolean(registration.consumedAt),
  };
}

/**
 * Resolves the registration a Paystack transaction belongs to. Read from
 * metadata.registrationId rather than by matching paymentReference, because
 * someone who clicks Pay twice has two live references and only the newest is
 * stored on the row — the metadata always points at the right registration.
 */
async function registrationForPayment(payment: PaystackTransaction) {
  const registrationId = (payment.metadata as { registrationId?: string } | null)?.registrationId;
  const registration = registrationId
    ? await prisma.registration.findFirst({
        where: { id: registrationId, archivedAt: null },
        include: { training: true },
      })
    : null;

  if (!registration) {
    throw new AppError(404, "NOT_FOUND", "We couldn't match this payment to a registration");
  }
  return registration;
}

/**
 * Step 3 — the Paystack redirect lands here. Verifies the payment server-side
 * and tells the page whether to ask for a password (new email) or just confirm
 * (email that already has an account). Read-only: it creates nothing.
 */
export async function registrationStatus(reference: string) {
  const payment = await verifyTransaction(reference);
  const registration = await registrationForPayment(payment);
  const existingUser = await prisma.user.findUnique({ where: { email: registration.email } });

  return {
    status: payment.status,
    paid: payment.status === "success",
    amount: payment.amount,
    currency: payment.currency,
    name: registration.name,
    email: registration.email,
    trainingTitle: registration.training.title,
    needsPassword: !existingUser,
    alreadyCompleted: Boolean(registration.consumedAt),
  };
}

/**
 * Step 4 — payment confirmed, so this is the point where the applicant finally
 * becomes a row in Mongo. Re-verifies the payment server-side (the status call
 * above is only for rendering and is never trusted alone), then creates the
 * User (unless the email already has an account) and the PENDING Application.
 */
export async function completeRegistration(input: CompleteRegistrationInput) {
  const payment = await verifyTransaction(input.reference);
  if (payment.status !== "success") {
    throw new AppError(402, "PAYMENT_NOT_CONFIRMED", "We couldn't confirm your payment for this reference");
  }

  const registration = await registrationForPayment(payment);
  if (registration.consumedAt) {
    throw new AppError(409, "ALREADY_COMPLETED", "This registration is already complete — log in instead");
  }

  // Record the payment before anything that can fail below, so money received
  // is never invisible even if account creation errors out.
  if (!registration.paidAt) {
    await prisma.registration.update({
      where: { id: registration.id },
      data: { paidAt: new Date(), paymentReference: payment.reference },
    });
    if (registration.sheetRowNumber) {
      await markRowPaid(registration.sheetRowNumber, {
        reference: payment.reference,
        amount: payment.amount,
        currency: payment.currency,
      });
    }
  }

  const existingUser = await prisma.user.findUnique({ where: { email: registration.email } });

  if (existingUser) {
    assertUsableAccount(existingUser);
    await assertNoLiveApplication(existingUser.id, registration.trainingId);
    await createApplicationFor(existingUser, registration, payment.reference);
    return { hasExistingAccount: true as const, email: existingUser.email };
  }

  if (!input.password) {
    throw new AppError(400, "PASSWORD_REQUIRED", "Choose a password to finish setting up your account");
  }

  const user = await prisma.user.create({
    data: {
      name: registration.name,
      email: registration.email,
      phone: registration.phone,
      passwordHash: await hashPassword(input.password),
      role: "STUDENT",
      isActive: true,
      lastLoginAt: null,
      passwordResetTokenHash: null,
      passwordResetExpiresAt: null,
      archivedAt: null,
    },
  });

  await createApplicationFor(user, registration, payment.reference);

  return { hasExistingAccount: false as const, token: signToken({ sub: user.id }), user: toPublicUser(user) };
}

/**
 * Creates the PENDING Application and consumes the registration so the link
 * can't be replayed. `motivation` stays null: the real text is in the Sheet,
 * and paymentReference is the cross-reference to that row (CLAUDE.md section 9a).
 */
async function createApplicationFor(user: User, registration: Registration & { training: Training }, reference: string) {
  await prisma.application.create({
    data: {
      userId: user.id,
      trainingId: registration.trainingId,
      levelSelected: registration.levelSelected,
      motivation: null,
      status: "PENDING",
      reviewedById: null,
      reviewNote: null,
      paymentReference: reference,
      archivedAt: null,
    },
  });

  await prisma.registration.update({
    where: { id: registration.id },
    data: { consumedAt: new Date() },
  });

  try {
    await sendApplicationReceivedEmail({ name: user.name, email: user.email }, registration.training.title);
  } catch (err) {
    console.error("[registrations] confirmation email failed", err);
  }
}
