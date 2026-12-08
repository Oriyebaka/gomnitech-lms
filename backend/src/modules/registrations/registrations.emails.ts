import { sendMail } from "../../lib/mailer";
import { env } from "../../lib/env";

interface Recipient {
  name: string;
  email: string;
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/**
 * Sent only once an admin has manually selected this applicant — never at
 * form-submit time (CLAUDE.md section 9a). Nothing about a fee reaches an
 * applicant before a human has chosen them; the amount is shown by Paystack's
 * own checkout at the link.
 */
export async function sendSelectionEmail(to: Recipient, rawToken: string, trainingTitle: string, expiresInDays: number) {
  const url = `${env.FRONTEND_URL}/verify-email?token=${rawToken}`;
  await sendMail({
    to: to.email,
    subject: `Congratulations — you've been selected for ${trainingTitle}`,
    text: `Hi ${to.name},

Congratulations. You have been selected for "${trainingTitle}" as part of our commitment to training 1,000 people in cybersecurity.

To confirm your place, complete your registration at the link below. It confirms your email address, takes your one-time administrative and certificate payment, and lets you set a password for your student account.

${url}

The amount is shown on the secure payment page. The training itself is free.

This link is personal to you and valid for ${expiresInDays} days.

Gomnitech Solutions`,
    html: `<p>Hi ${escapeHtml(to.name)},</p>
<p><strong>Congratulations.</strong> You have been selected for <strong>${escapeHtml(trainingTitle)}</strong>, as part of our commitment to training 1,000 people in cybersecurity.</p>
<p>To confirm your place, complete your registration at the link below. It confirms your email address, takes your one-time administrative and certificate payment, and lets you set a password for your student account.</p>
<p><a href="${url}">Confirm my place</a></p>
<p>The amount is shown on the secure payment page. The training itself is free.</p>
<p>This link is personal to you and valid for ${expiresInDays} days.</p>
<p>Gomnitech Solutions</p>`,
  });
}

/**
 * Sent when a selected applicant pays but never finishes setting up an
 * account (closed the tab on the Paystack redirect). Points them back at the
 * password step instead of a payment page they would pay at twice.
 */
export async function sendFinishAccountSetupEmail(to: Recipient, reference: string, trainingTitle: string) {
  const url = `${env.FRONTEND_URL}/create-account?reference=${encodeURIComponent(reference)}`;
  await sendMail({
    to: to.email,
    subject: "Finish setting up your Gomnitech account",
    text: `Hi ${to.name},

Your payment for "${trainingTitle}" is already confirmed — there's nothing more to pay. You just need to choose a password to finish setting up your account:

${url}

Gomnitech Solutions`,
    html: `<p>Hi ${escapeHtml(to.name)},</p>
<p>Your payment for <strong>${escapeHtml(trainingTitle)}</strong> is already confirmed — there's nothing more to pay. You just need to choose a password to finish setting up your account.</p>
<p><a href="${url}">Finish setting up my account</a></p>
<p>Gomnitech Solutions</p>`,
  });
}
