import { sendMail } from "../../lib/mailer";
import { env } from "../../lib/env";

interface Recipient {
  name: string;
  email: string;
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** Sent after a brand-new applicant pays and submits the registration form —
 * doubles as email verification, since only the real inbox owner can click it. */
export async function sendRegistrationInviteEmail(to: Recipient, rawToken: string, trainingTitle: string) {
  const createAccountUrl = `${env.FRONTEND_URL}/create-account?token=${rawToken}`;
  await sendMail({
    to: to.email,
    subject: "Verify your email and create your Gomnitech account",
    text: `Hi ${to.name},\n\nThanks for registering for "${trainingTitle}". Verify your email and set a password to access your account:\n\n${createAccountUrl}\n\nThis link expires in 72 hours. If you did not request this, you can ignore this email.\n\nGomnitech Solutions`,
    html: `<p>Hi ${escapeHtml(to.name)},</p><p>Thanks for registering for <strong>${escapeHtml(trainingTitle)}</strong>. Verify your email and set a password to access your account by clicking the link below.</p><p><a href="${createAccountUrl}">${createAccountUrl}</a></p><p>This link expires in 72 hours. If you did not request this, you can safely ignore this email.</p><p>Gomnitech Solutions</p>`,
  });
}
