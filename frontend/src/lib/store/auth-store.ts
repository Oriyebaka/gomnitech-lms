import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Role = "SUPER_ADMIN" | "INSTRUCTOR" | "STUDENT";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  isActive: boolean;
  lastLoginAt: string | null;
}

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  setAuth: (token: string, user: AuthUser) => void;
  clear: () => void;
}

// JWT is held here (persisted to localStorage) and sent as an Authorization
// header — see CLAUDE.md section 5, Auth, for why this was chosen over a cookie.
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      setAuth: (token, user) => set({ token, user }),
      clear: () => set({ token: null, user: null }),
    }),
    { name: "gomnitech-auth" }
  )
);

/**
 * True once the persisted session has been read from localStorage on the client.
 * During React hydration the store reports its server snapshot (no token), so
 * anything that redirects on "no token" must wait for this first — otherwise a
 * hard refresh on a protected page logs the user out.
 */
export function useAuthHydrated(): boolean {
  return useSyncExternalStore(
    (onChange) => useAuthStore.persist.onFinishHydration(onChange),
    () => useAuthStore.persist.hasHydrated(),
    () => false
  );
}
