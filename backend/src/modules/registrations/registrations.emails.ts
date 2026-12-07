import { sendMail } from "../../lib/mailer";
import { env } from "../../lib/env";

interface Recipient {
  name: string;
  email: string;
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function formatFee(feeNgn: number) {
  return `NGN ${feeNgn.toLocaleString("en-NG")}`;
}

/**
 * Sent immediately after the free registration form is submitted. One link
 * does both jobs described in CLAUDE.md section 9a: opening it verifies the
 * email (only the real inbox owner has it) and it is the only route to the
 * payment step, which is what actually filters applicants.
 */
export async function sendVerifyAndPayEmail(
  to: Recipient,
  rawToken: string,
  trainingTitle: string,
  feeNgn: number,
  expiresInDays: number
) {
  const url = `${env.FRONTEND_URL}/verify-email?token=${rawToken}`;
  const fee = formatFee(feeNgn);
  await sendMail({
    to: to.email,
    subject: "Verify your email and complete your Gomnitech registration",
    text: `Hi ${to.name},

Thanks for registering for "${trainingTitle}". We have your details.

One step left: confirm this email address and pay the one-time ${fee} administrative & certificate fee. Both happen at the link below.

${url}

Once your payment is confirmed you'll set a password, and your application goes to our team for class placement.

This link is valid for ${expiresInDays} days. If you did not register, you can safely ignore this email.

Gomnitech Solutions`,
    html: `<p>Hi ${escapeHtml(to.name)},</p>
<p>Thanks for registering for <strong>${escapeHtml(trainingTitle)}</strong>. We have your details.</p>
<p>One step left: confirm this email address and pay the one-time <strong>${fee}</strong> administrative &amp; certificate fee. Both happen at the link below.</p>
<p><a href="${url}">Verify my email and pay ${fee}</a></p>
<p>Once your payment is confirmed you'll set a password, and your application goes to our team for class placement.</p>
<p>This link is valid for ${expiresInDays} days. If you did not register, you can safely ignore this email.</p>
<p>Gomnitech Solutions</p>`,
  });
}

/**
 * Sent when someone re-submits the form after already paying but before
 * finishing account setup (they closed the tab on the Paystack redirect).
 * Points them back at the password step instead of asking them to pay twice.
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
