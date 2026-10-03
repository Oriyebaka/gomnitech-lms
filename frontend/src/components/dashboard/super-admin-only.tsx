"use client";

import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { useAuthStore } from "@/lib/store/auth-store";

/**
 * The (dashboard) layout only gates to SUPER_ADMIN or INSTRUCTOR; Users and the
 * audit log are SUPER_ADMIN only (CLAUDE.md section 8), so pages for those need
 * this extra check too — nav-config already hides the links from INSTRUCTOR, but
 * a direct URL visit must still be blocked client-side (the API enforces it either way).
 */
export function SuperAdminOnly({ children }: { children: React.ReactNode }) {
  const role = useAuthStore((s) => s.user?.role);

  if (role !== "SUPER_ADMIN") {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-card px-6 py-20 text-center">
        <ShieldAlert className="h-10 w-10 text-muted-foreground/40" />
        <p className="font-semibold text-foreground">You don&apos;t have access to this page.</p>
        <Link href="/admin" className="text-sm font-medium text-primary hover:text-secondary">
          Back to overview
        </Link>
      </div>
    );
  }

  return <>{children}</>;
}
