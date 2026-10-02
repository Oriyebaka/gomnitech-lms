import type { ReactNode } from "react";
import { RequireAuth } from "@/components/require-auth";
import { AppShell } from "@/components/dashboard/app-shell";

export default function PortalLayout({ children }: { children: ReactNode }) {
  return (
    <RequireAuth roles={["STUDENT"]}>
      <AppShell variant="student">{children}</AppShell>
    </RequireAuth>
  );
}
