import { sendMail } from "../../lib/mailer";
import { env } from "../../lib/env";

interface Recipient {
  name: string;
  email: string;
}

const DECISION_COPY = {
  ACCEPTED: {
    subject: "You're in — your Gomnitech training application was accepted",
    body: "Congratulations! Your application has been accepted and you are now enrolled. We'll share class details before the start date.",
  },
  REJECTED: {
    subject: "An update on your Gomnitech training application",
    body: "Thank you for applying. Unfortunately we're unable to offer you a place in this cohort. You're welcome to apply for a future training.",
  },
  WAITLISTED: {
    subject: "You're on the waitlist for Gomnitech training",
    body: "Thank you for applying. This cohort is currently full, so you've been placed on the waitlist. We'll contact you if a place opens up.",
  },
} as const;

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export async function sendApplicationReceivedEmail(to: Recipient, trainingTitle: string) {
  const portal = `${env.FRONTEND_URL}/dashboard/applications`;
  await sendMail({
    to: to.email,
    subject: `Application received: ${trainingTitle}`,
    text: `Hi ${to.name},\n\nWe've received your application for "${trainingTitle}". You'll be notified when your entrance assessment is ready and when a decision is made.\n\nTrack your application: ${portal}\n\nGomnitech Solutions`,
    html: `<p>Hi ${escapeHtml(to.name)},</p><p>We've received your application for <strong>${escapeHtml(trainingTitle)}</strong>. You'll be notified when your entrance assessment is ready and when a decision is made.</p><p><a href="${portal}">Track your application</a></p><p>Gomnitech Solutions</p>`,
  });
}

export async function sendAssessmentReadyEmail(to: Recipient, trainingTitle: string, durationMinutes: number) {
  const portal = `${env.FRONTEND_URL}/dashboard/assessments`;
  await sendMail({
    to: to.email,
    subject: `Your entrance assessment is ready: ${trainingTitle}`,
    text: `Hi ${to.name},\n\nYour entrance assessment for "${trainingTitle}" is ready to take. It's timed at ${durationMinutes} minutes once you start, so set aside enough time before you begin.\n\nTake it here: ${portal}\n\nGomnitech Solutions`,
    html: `<p>Hi ${escapeHtml(to.name)},</p><p>Your entrance assessment for <strong>${escapeHtml(trainingTitle)}</strong> is ready to take. It's timed at ${durationMinutes} minutes once you start, so set aside enough time before you begin.</p><p><a href="${portal}">Take your assessment</a></p><p>Gomnitech Solutions</p>`,
  });
}

export async function sendDecisionEmail(
  to: Recipient,
  trainingTitle: string,
  status: keyof typeof DECISION_COPY,
  note?: string | null
) {
  const copy = DECISION_COPY[status];
  const portal = `${env.FRONTEND_URL}/dashboard/applications`;
  const noteText = note ? `\n\nNote from the team: ${note}` : "";
  const noteHtml = note ? `<p><em>Note from the team:</em> ${escapeHtml(note)}</p>` : "";
  await sendMail({
    to: to.email,
    subject: copy.subject,
    text: `Hi ${to.name},\n\n${copy.body}\n\nTraining: ${trainingTitle}${noteText}\n\nView your application: ${portal}\n\nGomnitech Solutions`,
    html: `<p>Hi ${escapeHtml(to.name)},</p><p>${copy.body}</p><p>Training: <strong>${escapeHtml(trainingTitle)}</strong></p>${noteHtml}<p><a href="${portal}">View your application</a></p><p>Gomnitech Solutions</p>`,
  });
}
