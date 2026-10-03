import { api } from "./client";
import type { Role } from "@/lib/store/auth-store";

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface UserFilters {
  role?: Role;
  isActive?: boolean;
  q?: string;
  page?: number;
  pageSize?: number;
}

export interface UserPage {
  items: AdminUser[];
  total: number;
  page: number;
  pageSize: number;
}

export function listUsers(filters: UserFilters) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  const qs = params.toString();
  return api.get<UserPage>(`/api/users${qs ? `?${qs}` : ""}`);
}

export function updateUser(id: string, input: { role?: Role; isActive?: boolean }) {
  return api.patch<{ user: AdminUser }>(`/api/users/${id}`, input);
}
