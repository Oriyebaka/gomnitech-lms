import { api } from "./client";
import type { Level } from "./trainings";

export type AttemptStatus = "IN_PROGRESS" | "SUBMITTED" | "EXPIRED";

export interface AttemptQuestion {
  id: string;
  text: string;
  options: string[];
}

export interface AttemptReveal {
  correctIndex: number;
  explanation: string | null;
}

export interface Attempt {
  id: string;
  status: AttemptStatus;
  startedAt: string;
  deadline: string;
  submittedAt: string | null;
  answers: Record<string, number>;
  questions: AttemptQuestion[];
  assessment: { id: string; title: string; passMark: number; durationMinutes: number };
  score: number | null;
  percentage: number | null;
  passed: boolean | null;
  reveal?: Record<string, AttemptReveal>;
}

export function startAttempt(applicationId: string) {
  return api.post<{ attempt: Attempt }>(`/api/applications/${applicationId}/attempt`);
}

export function getAttempt(applicationId: string) {
  return api.get<{ attempt: Attempt }>(`/api/applications/${applicationId}/attempt`);
}

export function saveAnswer(applicationId: string, questionId: string, selectedIndex: number) {
  return api.patch<{ attempt: Attempt }>(`/api/applications/${applicationId}/attempt/answer`, {
    questionId,
    selectedIndex,
  });
}

export function submitAttempt(applicationId: string) {
  return api.post<{ attempt: Attempt }>(`/api/applications/${applicationId}/attempt/submit`);
}

export function resetAttempt(applicationId: string) {
  return api.patch<void>(`/api/applications/${applicationId}/attempt/reset`);
}

export interface AttemptResultItem {
  id: string;
  status: AttemptStatus;
  score: number | null;
  percentage: number | null;
  passed: boolean | null;
  submittedAt: string | null;
  user: { id: string; name: string; email: string };
  assessment: { id: string; title: string; passMark: number; level: Level | null; trainingId: string | null };
  application: { id: string; training: { id: string; title: string; slug: string } };
}

export interface AttemptFilters {
  assessmentId?: string;
  trainingId?: string;
  level?: Level;
  passed?: boolean;
  from?: string;
  to?: string;
  q?: string;
  page?: number;
  pageSize?: number;
}

export interface AttemptResultPage {
  items: AttemptResultItem[];
  total: number;
  page: number;
  pageSize: number;
}

function filtersToQuery(filters: AttemptFilters): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export function listAttempts(filters: AttemptFilters) {
  return api.get<AttemptResultPage>(`/api/attempts${filtersToQuery(filters)}`);
}

export function exportAttempts(filters: Omit<AttemptFilters, "page" | "pageSize">) {
  return api.download(`/api/attempts/export${filtersToQuery(filters)}`);
}

export interface AttemptStats {
  total: number;
  passed: number;
  failed: number;
  averagePercentage: number;
  distribution: { range: string; count: number }[];
}

export function attemptStats(assessmentId?: string) {
  const qs = assessmentId ? `?assessmentId=${assessmentId}` : "";
  return api.get<AttemptStats>(`/api/attempts/stats${qs}`);
}
