// One-off backfill. Registration rows created before selectedAt/selectedById
// existed are MISSING those fields, not null — and a Prisma `selectedAt: null`
// filter does not match a missing field on MongoDB (CLAUDE.md section 5).
// Without this, the admin Registrations page's default "Awaiting selection"
// filter silently hides every applicant who registered before this change.
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const result = await prisma.$runCommandRaw({
    update: "Registration",
    updates: [
      {
        q: { selectedAt: { $exists: false } },
        u: { $set: { selectedAt: null, selectedById: null } },
        multi: true,
      },
      { q: { tokenHash: { $exists: false } }, u: { $set: { tokenHash: null } }, multi: true },
      { q: { expiresAt: { $exists: false } }, u: { $set: { expiresAt: null } }, multi: true },
    ],
  });
  console.log("backfill result:", JSON.stringify(result));
  await prisma.$disconnect();
}

main();
