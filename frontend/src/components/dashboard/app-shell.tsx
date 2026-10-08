"use client";

import { useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Globe, LogOut, Menu, X } from "lucide-react";
import { useAuthStore } from "@/lib/store/auth-store";
import { NAV, type NavGroup, type ShellVariant } from "@/components/dashboard/nav-config";
import { cn } from "@/lib/utils";

const ROLE_LABEL = { SUPER_ADMIN: "Super admin", INSTRUCTOR: "Instructor", STUDENT: "Student" } as const;

function SidebarNav({ groups, onNavigate }: { groups: NavGroup[]; onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Dashboard" className="flex-1 space-y-7 overflow-y-auto px-4 py-6">
      {groups.map((group) => (
        <div key={group.label}>
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            {group.label}
          </p>
          <ul className="space-y-1">
            {group.items.map((item) => {
              const active = pathname === item.href;
              if (!item.ready) {
                return (
                  <li key={item.href}>
                    <span
                      aria-disabled
                      className="flex cursor-not-allowed items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted-foreground/70"
                    >
                      <item.icon className="h-[18px] w-[18px]" />
                      {item.label}
                      <span className="ml-auto rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide">
                        Soon
                      </span>
                    </span>
                  </li>
                );
              }
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    className={cn(
                      "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                      active
                        ? "bg-ink text-white"
                        : "text-foreground/75 hover:bg-tint-indigo hover:text-on-indigo"
                    )}
                  >
                    <item.icon className="h-[18px] w-[18px]" />
                    {item.label}
                    {active && (
                      <span aria-hidden className="ml-auto h-1.5 w-1.5 rounded-full bg-secondary" />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function SidebarFooter() {
  return (
    <div className="border-t border-border p-4">
      <Link
        href="/"
        className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-foreground/75 hover:bg-tint-indigo hover:text-on-indigo"
      >
        <Globe className="h-[18px] w-[18px]" />
        Back to website
      </Link>
    </div>
  );
}

function Brand() {
  return (
    <Link href="/" className="inline-flex">
      <Image
        src="/brand/logo-horizontal-primary.png"
        alt="Gomnitech Solutions Ltd."
        width={319}
        height={100}
        priority
        className="h-8 w-auto"
      />
    </Link>
  );
}

export function AppShell({ variant, children }: { variant: ShellVariant; children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const clear = useAuthStore((s) => s.clear);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const groups = NAV[variant]
    .map((g) => ({ ...g, items: g.items.filter((i) => !i.roles || (user && i.roles.includes(user.role))) }))
    .filter((g) => g.items.length > 0);

  const title = groups.flatMap((g) => g.items).find((i) => i.href === pathname)?.label ?? "Dashboard";
  const initials = (user?.name ?? "?")
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

  function logout() {
    clear();
    router.push("/");
  }

  return (
    <div className="min-h-screen bg-canvas">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-border bg-background lg:flex">
        <div className="flex h-[72px] items-center px-6">
          <Brand />
        </div>
        <SidebarNav groups={groups} />
        <SidebarFooter />
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 z-40 bg-ink/50 backdrop-blur-sm lg:hidden"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 34 }}
              className="fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col bg-background shadow-2xl lg:hidden"
            >
              <div className="flex h-16 items-center justify-between px-5">
                <Brand />
                <button
                  type="button"
                  aria-label="Close menu"
                  onClick={() => setDrawerOpen(false)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-tint-indigo"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <SidebarNav groups={groups} onNavigate={() => setDrawerOpen(false)} />
              <SidebarFooter />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-border/70 bg-canvas/85 backdrop-blur-xl">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:h-[72px] lg:px-8">
            <button
              type="button"
              aria-label="Open menu"
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen(true)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="truncate text-lg font-bold tracking-tight text-foreground">{title}</h1>

            <div className="ml-auto flex items-center gap-3">
              <div className="flex items-center gap-3 rounded-full border border-border bg-card py-1 pl-1 pr-1 sm:pr-4">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-primary to-secondary text-xs font-bold text-white">
                  {initials}
                </span>
                <span className="hidden leading-tight sm:block">
                  <span className="block max-w-[160px] truncate text-sm font-semibold text-foreground">
                    {user?.name}
                  </span>
                  <span className="block text-[11px] text-muted-foreground">
                    {user ? ROLE_LABEL[user.role] : ""}
                  </span>
                </span>
              </div>
              <button
                type="button"
                onClick={logout}
                aria-label="Log out"
                title="Log out"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background text-foreground/70 transition-colors hover:border-destructive/40 hover:text-destructive"
              >
                <LogOut className="h-[18px] w-[18px]" />
              </button>
            </div>
          </div>
        </header>

        <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
