import { api } from "./client";

export interface AuditLogEntry {
  id: string;
  action: string;
  model: string;
  recordId: string | null;
  ip: string | null;
  diff: unknown;
  createdAt: string;
  actor: { id: string; name: string; email: string } | null;
}

export interface AuditLogFilters {
  model?: string;
  action?: string;
  actorId?: string;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
}

export interface AuditLogPage {
  items: AuditLogEntry[];
  total: number;
  page: number;
  pageSize: number;
}

export function listAuditLog(filters: AuditLogFilters) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  const qs = params.toString();
  return api.get<AuditLogPage>(`/api/audit-log${qs ? `?${qs}` : ""}`);
}

export function getAuditLogFacets() {
  return api.get<{ models: string[]; actions: string[] }>("/api/audit-log/facets");
}
