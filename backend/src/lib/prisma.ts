import "./env";
import { Prisma, PrismaClient } from "@prisma/client";
import { getRequestContext } from "./request-context";

const WRITE_OPERATIONS = new Set([
  "create",
  "createMany",
  "update",
  "updateMany",
  "upsert",
  "delete",
  "deleteMany",
]);

const SENSITIVE_FIELDS = new Set(["passwordHash", "password"]);

function redact(value: unknown): unknown {
  if (value === null || typeof value !== "object") return value;
  // Never copy binary into the audit diff. Without this, uploading a cover
  // image would write the entire file a second time, into AuditLog.diff.
  if (Buffer.isBuffer(value) || value instanceof Uint8Array) {
    return `[binary ${(value as Uint8Array).byteLength} bytes]`;
  }
  if (Array.isArray(value)) return value.map(redact);
  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
    out[key] = SENSITIVE_FIELDS.has(key) ? "[redacted]" : redact(val);
  }
  return out;
}

function extractId(result: unknown): string | undefined {
  if (result && typeof result === "object" && "id" in result) {
    return String((result as { id: unknown }).id);
  }
  return undefined;
}

// Unextended client used only for writing audit entries, so the audit write
// itself never re-enters $allOperations below (which would recurse forever).
//
// Cached on globalThis: on a persistent process (a VPS, Render) this module
// only ever loads once, so the cache is a no-op. On Vercel's serverless
// functions, module scope is re-evaluated on every cold start but reused
// across warm invocations of the same instance — without this, a burst of
// concurrent cold starts would each open their own MongoDB connection pool.
const globalForPrisma = globalThis as unknown as { __rawPrisma?: PrismaClient };
const rawPrisma = globalForPrisma.__rawPrisma ?? new PrismaClient();
globalForPrisma.__rawPrisma = rawPrisma;

/**
 * Atlas connection singleton. Every write (create/update/delete) is mirrored
 * to AuditLog with the actor and IP pulled from the AsyncLocalStorage request
 * context set up in middleware/audit.ts — see CLAUDE.md section 5.
 */
export const prisma = rawPrisma.$extends({
  name: "audit-log",
  query: {
    $allOperations: async ({ model, operation, args, query }) => {
      const result = await query(args);

      if (!model || model === "AuditLog" || !WRITE_OPERATIONS.has(operation)) {
        return result;
      }

      const ctx = getRequestContext();

      rawPrisma.auditLog
        .create({
          data: {
            actorId: ctx.actorId,
            action: operation,
            model,
            recordId: extractId(result) ?? null,
            ip: ctx.ip,
            diff: redact(args) as Prisma.InputJsonValue,
            archivedAt: null,
          },
        })
        .catch((err: unknown) => {
          console.error("[audit-log] failed to write entry", err);
        });

      return result;
    },
  },
});
