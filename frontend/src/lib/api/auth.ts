import { api } from "./client";
import type { AuthUser } from "@/lib/store/auth-store";

interface AuthResponse {
  token: string;
  user: AuthUser;
}

export function signup(input: { name: string; email: string; phone?: string; password: string }) {
  return api.post<AuthResponse>("/api/auth/signup", input);
}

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
