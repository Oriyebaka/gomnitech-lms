import { api } from "./client";
import type { AuthUser } from "@/lib/store/auth-store";

interface AuthResponse {
  token: string;
  user: AuthUser;
}

// Self-signup removed (post-v1 — see CLAUDE.md section 9) — accounts are
// created via lib/api/registrations.ts's redeemInvite instead.

export function login(input: { email: string; password: string }) {
  return api.post<AuthResponse>("/api/auth/login", input);
}

export function forgotPassword(input: { email: string }) {
  return api.post<{ message: string }>("/api/auth/forgot-password", input);
}

export function resetPassword(input: { token: string; password: string }) {
  return api.post<{ message: string }>("/api/auth/reset-password", input);
}

export function me() {
  return api.get<{ user: AuthUser }>("/api/auth/me");
}

export function updateProfile(input: { name: string; phone?: string }) {
  return api.patch<{ user: AuthUser }>("/api/auth/me", input);
}

export function changePassword(input: { currentPassword: string; newPassword: string }) {
  return api.post<{ message: string }>("/api/auth/change-password", input);
}
