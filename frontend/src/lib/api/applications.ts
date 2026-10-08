import { api } from "./client";
import type { Level } from "./trainings";
import type { AttemptStatus } from "./attempts";

export interface ApplicationAttemptSummary {
  id: string;
  status: AttemptStatus;
  score: number | null;
  percentage: number | null;
  passed: boolean | null;
  startedAt: string;
  submittedAt: string | null;
}

export type ApplicationStatus =
  | "PENDING"
  | "ASSESSMENT_PENDING"
  | "ASSESSED"
  | "ACCEPTED"
  | "REJECTED"
  | "WAITLISTED";

export type Decision = "ACCEPTED" | "REJECTED" | "WAITLISTED";

export interface Application {
  id: string;
  levelSelected: Level;
  motivation: string | null;
  status: ApplicationStatus;
  reviewNote: string | null;
  createdAt: string;
  updatedAt: string;
  training: { id: string; title: string; slug: string; level: Level; coverImage: string | null; startDate: string | null };
  user: { id: string; name: string; email: string; phone: string | null };
  reviewedBy: { id: string; name: string } | null;
  /** 0 or 1 entries in practice — one attempt per application (phase 5). */
  attempts: ApplicationAttemptSummary[];
}

export interface ApplicationFilters {
  trainingId?: string;
  level?: Level;
  status?: ApplicationStatus;
  from?: string;
  to?: string;
  q?: string;
  page?: number;
  pageSize?: number;
}

export interface ApplicationPage {
  items: Application[];
  total: number;
  page: number;
  pageSize: number;
}

export function createApplication(input: { trainingId: string; levelSelected: Level; motivation: string }) {
  return api.post<{ application: Application }>("/api/applications", input);
}

export function listMyApplications() {
  return api.get<{ applications: Application[] }>("/api/applications/mine");
}

function filtersToQuery(filters: ApplicationFilters): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export function listApplications(filters: ApplicationFilters) {
  return api.get<ApplicationPage>(`/api/applications${filtersToQuery(filters)}`);
}

export function exportApplications(filters: Omit<ApplicationFilters, "page" | "pageSize">) {
  return api.download(`/api/applications/export${filtersToQuery(filters)}`);
}

export function applicationStats() {
  return api.get<{ total: number; byStatus: Partial<Record<ApplicationStatus, number>> }>("/api/applications/stats");
}

export function applicationKeywords() {
  return api.get<{ keywords: { word: string; count: number }[] }>("/api/applications/keywords");
}

export function decideApplication(id: string, input: { status: Decision; note?: string }) {
  return api.patch<{ application: Application }>(`/api/applications/${id}/decision`, input);
}
