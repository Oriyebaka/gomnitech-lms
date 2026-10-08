"use client";

import { useEffect, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { RotateCcw, Search, Users as UsersIcon } from "lucide-react";
import { listUsers, updateUser, type AdminUser, type UserFilters } from "@/lib/api/users";
import { useAuthStore, type Role } from "@/lib/store/auth-store";
import { ApiError } from "@/lib/api/client";
import { formatStartDate } from "@/lib/training-level";
import { SuperAdminOnly } from "@/components/dashboard/super-admin-only";
import { DataTable, Pagination, type Column } from "@/components/data-table/data-table";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 20;
const ROLES: Role[] = ["SUPER_ADMIN", "INSTRUCTOR", "STUDENT"];
const ROLE_LABEL: Record<Role, string> = { SUPER_ADMIN: "Super admin", INSTRUCTOR: "Instructor", STUDENT: "Student" };
const CONTROL =
  "h-10 rounded-lg border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

type Filters = Omit<UserFilters, "page" | "pageSize" | "q">;

function UsersTable() {
  const queryClient = useQueryClient();
  const currentUserId = useAuthStore((s) => s.user?.id);
  const [filters, setFilters] = useState<Filters>({});
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [rowError, setRowError] = useState<string | null>(null);

  useEffect(() => {
    const id = setTimeout(() => {
      setQ(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(id);
  }, [search]);

  const { data, isLoading, isError, isFetching } = useQuery({
    queryKey: ["users", "admin", { ...filters, q, page }],
    queryFn: () => listUsers({ ...filters, q: q || undefined, page, pageSize: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });

  const mutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: { role?: Role; isActive?: boolean } }) => updateUser(id, input),
    onSuccess: () => {
      setRowError(null);
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
    onError: (err) => setRowError(err instanceof ApiError ? err.message : "Something went wrong. Please try again."),
  });

  function update<K extends keyof Filters>(key: K, value: Filters[K] | "") {
    setFilters((f) => ({ ...f, [key]: value === "" ? undefined : value }));
    setPage(1);
  }

  function reset() {
    setFilters({});
    setSearch("");
    setQ("");
    setPage(1);
  }

  const hasFilters = Object.values(filters).some((v) => v !== undefined) || !!q;

  const columns: Column<AdminUser>[] = [
    {
      header: "User",
      cell: (u) => (
        <div className="min-w-0">
          <p className="font-semibold text-foreground">{u.name}</p>
          <p className="truncate text-xs text-muted-foreground">{u.email}</p>
        </div>
      ),
    },
    {
      header: "Role",
      cell: (u) => (
        <select
          aria-label={`Role for ${u.name}`}
          value={u.role}
          disabled={u.id === currentUserId || mutation.isPending}
          onChange={(e) => mutation.mutate({ id: u.id, input: { role: e.target.value as Role } })}
          className={cn(CONTROL, "h-9")}
        >
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABEL[r]}
            </option>
          ))}
        </select>
      ),
    },
    {
      header: "Status",
      cell: (u) => (
        <button
          type="button"
          disabled={u.id === currentUserId || mutation.isPending}
          onClick={() => mutation.mutate({ id: u.id, input: { isActive: !u.isActive } })}
          className={cn(
            "rounded-full px-2.5 py-1 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60",
            u.isActive ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100" : "bg-muted text-muted-foreground hover:bg-muted/70"
          )}
        >
          {u.isActive ? "Active" : "Deactivated"}
        </button>
      ),
    },
    { header: "Last login", cell: (u) => (u.lastLoginAt ? formatStartDate(u.lastLoginAt) : "Never") },
    { header: "Joined", cell: (u) => formatStartDate(u.createdAt) },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Users</h2>
        <p className="mt-1 text-sm text-muted-foreground">Activate, deactivate, or change a user&apos;s role.</p>
      </div>

      {rowError && (
        <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {rowError}
        </p>
      )}

      <section className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-[0_1px_2px_rgb(11_17_36/0.04),0_12px_32px_-24px_rgb(11_17_36/0.25)]">
        <div className="grid gap-3 border-b border-border p-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_0.8fr_0.8fr_auto]">
          <label className="relative sm:col-span-2 lg:col-span-1">
            <span className="sr-only">Search users</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or email"
              className={cn(CONTROL, "w-full pl-9")}
            />
          </label>
          <select
            aria-label="Role"
            value={filters.role ?? ""}
            onChange={(e) => update("role", e.target.value as Role | "")}
            className={CONTROL}
          >
            <option value="">All roles</option>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABEL[r]}
              </option>
            ))}
          </select>
          <select
            aria-label="Status"
            value={filters.isActive === undefined ? "" : String(filters.isActive)}
            onChange={(e) => update("isActive", e.target.value === "" ? "" : e.target.value === "true")}
            className={CONTROL}
          >
            <option value="">All statuses</option>
            <option value="true">Active</option>
            <option value="false">Deactivated</option>
          </select>
          <button
            type="button"
            onClick={reset}
            disabled={!hasFilters}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-transparent px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" />
            Reset
          </button>
        </div>

        {isError ? (
          <p className="p-6 text-sm text-destructive">Couldn&apos;t load users. Please refresh.</p>
        ) : (
          <div className={cn("transition-opacity", isFetching && !isLoading && "opacity-60")}>
            <DataTable
              columns={columns}
              rows={data?.items ?? []}
              getRowId={(u) => u.id}
              loading={isLoading}
              empty={
                hasFilters ? (
                  "No users match these filters."
                ) : (
                  <div className="py-10 text-center">
                    <UsersIcon className="mx-auto mb-3 h-10 w-10 text-muted-foreground/40" />
                    <p>No users yet.</p>
                  </div>
                )
              }
              renderMobile={(u) => (
                <div className="space-y-2">
                  <p className="font-semibold text-foreground">{u.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{u.email}</p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <select
                      aria-label={`Role for ${u.name}`}
                      value={u.role}
                      disabled={u.id === currentUserId || mutation.isPending}
                      onChange={(e) => mutation.mutate({ id: u.id, input: { role: e.target.value as Role } })}
                      className={cn(CONTROL, "h-9")}
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>
                          {ROLE_LABEL[r]}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={u.id === currentUserId || mutation.isPending}
                      onClick={() => mutation.mutate({ id: u.id, input: { isActive: !u.isActive } })}
                      className={cn(
                        "rounded-full px-2.5 py-1 text-xs font-semibold disabled:opacity-60",
                        u.isActive ? "bg-emerald-50 text-emerald-700" : "bg-muted text-muted-foreground"
                      )}
                    >
                      {u.isActive ? "Active" : "Deactivated"}
                    </button>
                  </div>
                </div>
              )}
            />
          </div>
        )}

        {data && data.total > 0 && (
          <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPageChange={setPage} />
        )}
      </section>
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <SuperAdminOnly>
      <UsersTable />
    </SuperAdminOnly>
  );
}
