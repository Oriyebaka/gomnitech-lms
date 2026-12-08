import nodemailer from "nodemailer";
import { env } from "./env";

const transporter = env.SMTP_HOST
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT ?? 587,
      secure: env.SMTP_PORT === 465,
      auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASSWORD } : undefined,
    })
  : null;

/**
 * Whether real delivery is possible. Callers that need the recipient to
 * actually receive something — the selection email is the whole mechanism for
 * telling an applicant they were chosen — must report this to the user rather
 * than let the log fallback below look like a successful send.
 */
export function isMailConfigured(): boolean {
  return transporter !== null;
}

interface MailOptions {
  to: string;
  subject: string;
  text: string;
  html: string;
}

// Falls back to logging instead of sending when SMTP isn't configured, so the
// rest of the app (forgot-password, etc.) is still usable in local dev before
// real SMTP creds are set in backend/.env.
export async function sendMail(options: MailOptions): Promise<void> {
  if (!transporter) {
    console.log(
      `[mailer] SMTP not configured — not sending. Would have sent to ${options.to}: "${options.subject}"\n${options.text}`
    );
    return;
  }

  await transporter.sendMail({
    from: env.SMTP_FROM ?? "Gomnitech Solutions <no-reply@gomnitech.com>",
    to: options.to,
    subject: options.subject,
    text: options.text,
    html: options.html,
  });
}
