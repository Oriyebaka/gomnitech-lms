import { api } from "./client";

export type Level = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";

export interface Training {
  id: string;
  title: string;
  slug: string;
  description: string;
  level: Level;
  coverImage: string | null;
  startDate: string | null;
  capacity: number | null;
  isActive: boolean;
}

export function listTrainings(level?: Level) {
  const query = level ? `?level=${level}` : "";
  return api.get<{ trainings: Training[] }>(`/api/trainings${query}`);
}

export function getTraining(slug: string) {
  return api.get<{ training: Training }>(`/api/trainings/${slug}`);
}

export function listAdminTrainings() {
  return api.get<{ trainings: Training[] }>("/api/trainings/admin");
}

export interface TrainingInput {
  title: string;
  description: string;
  level: Level;
  coverImage?: string;
  startDate?: string;
  capacity?: number;
  isActive?: boolean;
}

export function createTraining(input: TrainingInput) {
  return api.post<{ training: Training }>("/api/trainings", input);
}

export function updateTraining(id: string, input: Partial<TrainingInput>) {
  return api.patch<{ training: Training }>(`/api/trainings/${id}`, input);
}

export function archiveTraining(id: string) {
  return api.delete<void>(`/api/trainings/${id}`);
}
