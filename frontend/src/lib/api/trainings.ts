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
