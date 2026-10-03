import { api } from "./client";
import type { Level } from "./trainings";

export type EnrollmentStatus = "ACTIVE" | "COMPLETED" | "WITHDRAWN";

export interface Enrollment {
  id: string;
  status: EnrollmentStatus;
  enrolledAt: string;
  training: { id: string; title: string; slug: string; level: Level; coverImage: string | null; startDate: string | null };
}

export function listMyEnrollments() {
  return api.get<{ enrollments: Enrollment[] }>("/api/enrollments/mine");
}
