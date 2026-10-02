import { sendMail } from "../../lib/mailer";
import { env } from "../../lib/env";

export async function sendPasswordResetEmail(to: string, rawToken: string): Promise<void> {
  const resetUrl = `${env.FRONTEND_URL}/reset-password?token=${rawToken}`;

  await sendMail({
    to,
    subject: "Reset your Gomnitech Solutions password",
    text: `Reset your password: ${resetUrl}\n\nThis link expires in 1 hour. If you did not request this, you can ignore this email.`,
    html: `<p>Reset your Gomnitech Solutions password by clicking the link below.</p><p><a href="${resetUrl}">${resetUrl}</a></p><p>This link expires in 1 hour. If you did not request this, you can safely ignore this email.</p>`,
  });
}
