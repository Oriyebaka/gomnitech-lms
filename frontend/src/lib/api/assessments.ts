import { api } from "./client";
import type { Level } from "./trainings";

export interface AssessmentSummary {
  id: string;
  title: string;
  trainingId: string | null;
  level: Level | null;
  passMark: number;
  durationMinutes: number;
  isActive: boolean;
  showExplanations: boolean;
  training: { id: string; title: string; slug: string; level: Level } | null;
  _count: { questions: number };
}

export interface AdminQuestion {
  id: string;
  assessmentId: string;
  text: string;
  options: string[];
  correctIndex: number;
  order: number;
  explanation: string | null;
}

export interface AssessmentDetail extends AssessmentSummary {
  questions: AdminQuestion[];
}

export interface AssessmentInput {
  title: string;
  trainingId?: string | null;
  level?: Level | null;
  passMark: number;
  durationMinutes: number;
  isActive?: boolean;
  showExplanations?: boolean;
}

export interface QuestionInput {
  text: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

export interface ImportResult {
  importedCount: number;
  errors: { row: number; message: string }[];
}

export function listAssessments(filters?: { trainingId?: string; level?: Level; isActive?: boolean }) {
  const params = new URLSearchParams();
  if (filters?.trainingId) params.set("trainingId", filters.trainingId);
  if (filters?.level) params.set("level", filters.level);
  if (filters?.isActive !== undefined) params.set("isActive", String(filters.isActive));
  const qs = params.toString();
  return api.get<{ assessments: AssessmentSummary[] }>(`/api/assessments${qs ? `?${qs}` : ""}`);
}

export function getAssessment(id: string) {
  return api.get<{ assessment: AssessmentDetail }>(`/api/assessments/${id}`);
}

export function createAssessment(input: AssessmentInput) {
  return api.post<{ assessment: AssessmentSummary }>("/api/assessments", input);
}

export function updateAssessment(id: string, input: Partial<AssessmentInput>) {
  return api.patch<{ assessment: AssessmentSummary }>(`/api/assessments/${id}`, input);
}

export function archiveAssessment(id: string) {
  return api.delete<void>(`/api/assessments/${id}`);
}

export function addQuestion(assessmentId: string, input: QuestionInput) {
  return api.post<{ question: AdminQuestion }>(`/api/assessments/${assessmentId}/questions`, input);
}

export function updateQuestion(assessmentId: string, questionId: string, input: Partial<QuestionInput>) {
  return api.patch<{ question: AdminQuestion }>(`/api/assessments/${assessmentId}/questions/${questionId}`, input);
}

export function archiveQuestion(assessmentId: string, questionId: string) {
  return api.delete<void>(`/api/assessments/${assessmentId}/questions/${questionId}`);
}

export function reorderQuestions(assessmentId: string, questionIds: string[]) {
  return api.patch<void>(`/api/assessments/${assessmentId}/questions/reorder`, { questionIds });
}

export function importQuestions(assessmentId: string, file: File) {
  const form = new FormData();
  form.append("file", file);
  return api.upload<ImportResult>(`/api/assessments/${assessmentId}/questions/import`, form);
}
