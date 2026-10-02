import type { ReactNode } from "react";
import { RequireAuth } from "@/components/require-auth";
import { AppShell } from "@/components/dashboard/app-shell";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <RequireAuth roles={["SUPER_ADMIN", "INSTRUCTOR"]}>
      <AppShell variant="admin">{children}</AppShell>
    </RequireAuth>
  );
}
