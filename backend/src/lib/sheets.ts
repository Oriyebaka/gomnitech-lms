import { google, type sheets_v4 } from "googleapis";
import { env } from "./env";
import { AppError } from "./errors";

// The registration form's content (motivation, PC/internet access, etc.) is
// stored here, not in MongoDB — see CLAUDE.md section 9. A missing config
// throws a clear 503 instead of crashing the whole app at boot, same pattern
// as lib/mailer.ts's SMTP fallback.
function requireConfig(): { spreadsheetId: string; email: string; key: string } {
  if (!env.GOOGLE_SHEETS_SPREADSHEET_ID || !env.GOOGLE_SERVICE_ACCOUNT_EMAIL || !env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY) {
    throw new AppError(
      503,
      "SHEETS_NOT_CONFIGURED",
      "Registration storage is not configured yet. Set the GOOGLE_* env vars and try again shortly."
    );
  }
  return {
    spreadsheetId: env.GOOGLE_SHEETS_SPREADSHEET_ID,
    email: env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key: env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY,
  };
}

let cachedClient: sheets_v4.Sheets | null = null;

function getClient(email: string, key: string): sheets_v4.Sheets {
  if (cachedClient) return cachedClient;
  const auth = new google.auth.JWT({
    email,
    // The service account JSON's private_key has literal "\n" sequences once
    // it's pasted into a single-line env var; turn them back into real newlines.
    key: key.replace(/\\n/g, "\n"),
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
  cachedClient = google.sheets({ version: "v4", auth });
  return cachedClient;
}

// Sheet must have a tab literally named "Registrations" — see README "Google
// Sheets setup" for creating it and sharing it with the service account email.
const SHEET_RANGE = "Registrations!A:K";

export const REGISTRATION_SHEET_HEADER = [
  "Submitted at",
  "Name",
  "Email",
  "Phone",
  "Training",
  "Level",
  "Has internet access",
  "Has a PC",
  "Motivation",
  "Payment reference",
  "Amount paid",
] as const;

/** Appends one row. Throws SHEETS_UNAVAILABLE on any failure — this is the only
 * place the registration form's content is stored, so a failed write must
 * surface as an error, not be silently swallowed like a notification email. */
export async function appendRegistrationRow(row: (string | number)[]): Promise<void> {
  const { spreadsheetId, email, key } = requireConfig();
  const sheets = getClient(email, key);

  try {
    await sheets.spreadsheets.values.append({
      spreadsheetId,
      range: SHEET_RANGE,
      valueInputOption: "USER_ENTERED",
      requestBody: { values: [row] },
    });
  } catch (err) {
    console.error("[sheets] append failed", err);
    throw new AppError(
      502,
      "SHEETS_UNAVAILABLE",
      "Could not save your registration right now. Please try again shortly, or contact us if this keeps happening."
    );
  }
}
