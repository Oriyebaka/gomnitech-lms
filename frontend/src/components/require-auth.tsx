"use client";

import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useAuthHydrated, useAuthStore, type Role } from "@/lib/store/auth-store";
import { me } from "@/lib/api/auth";

interface RequireAuthProps {
  /** Omit to just require being logged in, regardless of role. */
  roles?: Role[];
  children: ReactNode;
}

export function RequireAuth({ roles, children }: RequireAuthProps) {
  const router = useRouter();
  const pathname = usePathname();
  const hydrated = useAuthHydrated();
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const setAuth = useAuthStore((s) => s.setAuth);
  const clear = useAuthStore((s) => s.clear);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["auth", "me"],
    queryFn: me,
    enabled: hydrated && !!token,
    retry: false,
  });

  useEffect(() => {
    if (hydrated && !token) {
      router.replace(`/login?returnTo=${encodeURIComponent(pathname)}`);
    }
  }, [hydrated, token, pathname, router]);

  useEffect(() => {
    if (isError) {
      clear();
      router.replace(`/login?returnTo=${encodeURIComponent(pathname)}`);
    }
  }, [isError, clear, pathname, router]);

  useEffect(() => {
    if (data?.user && token) {
      setAuth(token, data.user);
    }
  }, [data, token, setAuth]);

  if (!hydrated || !token || isLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Loading…
      </div>
    );
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-2 text-center">
        <p className="text-lg font-semibold text-foreground">You don&apos;t have access to this page.</p>
        <Link href="/" className="text-sm text-primary underline">
          Go home
        </Link>
      </div>
    );
  }

  return <>{children}</>;
}
