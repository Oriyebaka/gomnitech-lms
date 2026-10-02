import {
  BarChart3,
  ClipboardCheck,
  FileText,
  GraduationCap,
  LayoutDashboard,
  ScrollText,
  UserCircle,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/lib/store/auth-store";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** False until the phase that builds this page lands — rendered disabled with a "Soon" tag. */
  ready: boolean;
  roles?: Role[];
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export type ShellVariant = "student" | "admin";

export const NAV: Record<ShellVariant, NavGroup[]> = {
  student: [
    {
      label: "Main menu",
      items: [{ label: "Overview", href: "/dashboard", icon: LayoutDashboard, ready: true }],
    },
    {
      label: "Learning",
      items: [
        { label: "Applications", href: "/dashboard/applications", icon: FileText, ready: true },
        { label: "Assessments", href: "/dashboard/assessments", icon: ClipboardCheck, ready: false },
        { label: "Results", href: "/dashboard/results", icon: BarChart3, ready: false },
        { label: "Enrollments", href: "/dashboard/enrollments", icon: GraduationCap, ready: false },
      ],
    },
    {
      label: "Account",
      items: [{ label: "Profile", href: "/dashboard/profile", icon: UserCircle, ready: false }],
    },
  ],
  admin: [
    {
      label: "Main menu",
      items: [{ label: "Overview", href: "/admin", icon: LayoutDashboard, ready: true }],
    },
    {
      label: "Training",
      items: [
        { label: "Trainings", href: "/admin/trainings", icon: GraduationCap, ready: false },
        { label: "Assessments", href: "/admin/assessments", icon: ClipboardCheck, ready: false },
        { label: "Applications", href: "/admin/applications", icon: FileText, ready: true },
        { label: "Results", href: "/admin/results", icon: BarChart3, ready: false },
      ],
    },
    {
      label: "Administration",
      items: [
        { label: "Users", href: "/admin/users", icon: Users, ready: false, roles: ["SUPER_ADMIN"] },
        { label: "Audit log", href: "/admin/audit-log", icon: ScrollText, ready: false, roles: ["SUPER_ADMIN"] },
      ],
    },
  ],
};
