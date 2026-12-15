"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import {
  AlertCircle,
  ChevronDown,
  Eye,
  Pencil,
  Plus,
  Power,
  Search,
  UserCheck,
  UserX,
  Users,
} from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { selectAuthUser } from "@/features/auth/auth.selectors";
import { refreshPermissions } from "@/features/auth/auth.actions";
import { useHasComponentPermission } from "@/features/permissions/permissions.hooks";
import { getApiErrorMessage, isForbiddenError } from "@/lib/api/errors";
import { cn } from "@/lib/utils/cn";
import { formatDateTime, getInitials } from "@/lib/utils/format";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

import { getRoleOptions, getUsersList, updateUserStatus } from "../users.api";
import type { ManagedUser, RoleOption, UsersSummary } from "../users.types";
import { getUserRoleName } from "../users.utils";

type StatusFilter = "all" | "active" | "inactive";

const PAGE_LIMIT = 10;

export function UsersView() {
  const dispatch = useAppDispatch();
  const currentUser = useAppSelector(selectAuthUser);

  const canViewCards = useHasComponentPermission(
    "user_management",
    "user_cards",
  );
  const canViewTable = useHasComponentPermission(
    "user_management",
    "user_table",
  );
  const canViewList = canViewCards || canViewTable;
  const canCreate = useHasComponentPermission("user_management", "add_user");
  const canEdit = useHasComponentPermission("user_management", "user_edit");
  const canActivate = useHasComponentPermission(
    "user_management",
    "user_activate",
  );
  const canViewDetail = useHasComponentPermission(
    "user_management",
    "user_view_by_id",
  );
  const showActions = canViewDetail || canEdit || canActivate;

  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [summary, setSummary] = useState<UsersSummary>({
    totalUsers: 0,
    activeUsers: 0,
    inactiveUsers: 0,
  });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const [statusTarget, setStatusTarget] = useState<ManagedUser | null>(null);
  const [statusSaving, setStatusSaving] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getUsersList({
        page,
        limit: PAGE_LIMIT,
        search: search.trim() || undefined,
        roleId: roleFilter !== "all" ? roleFilter : undefined,
        isActive: statusFilter === "all" ? undefined : statusFilter === "active",
      });

      setUsers(result.users);
      setTotalPages(result.pagination.totalPages || 1);
      setTotalUsers(result.pagination.totalUsers);
      if (result.summary) {
        setSummary(result.summary);
      } else {
        setSummary((current) => ({ ...current, totalUsers: result.pagination.totalUsers }));
      }
      setError(null);
    } catch (reason) {
      setUsers([]);
      setError(
        isForbiddenError(reason)
          ? "Your role does not include access to view the user directory."
          : getApiErrorMessage(reason),
      );
    } finally {
      setLoading(false);
    }
  }, [page, roleFilter, search, statusFilter]);

  useEffect(() => {
    if (!canViewList) {
      return;
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetches remote data on filter/page changes.
    void loadUsers();
  }, [canViewList, loadUsers]);

  useEffect(() => {
    if (!canViewList) {
      return;
    }

    let cancelled = false;
    void getRoleOptions()
      .then((result) => {
        if (!cancelled) setRoles(result);
      })
      .catch(() => {
        if (!cancelled) setRoles([]);
      });

    return () => {
      cancelled = true;
    };
  }, [canViewList]);

  const activeCount = summary.activeUsers;
  const inactiveCount = summary.inactiveUsers;
  const hasFilters =
    search.trim().length > 0 ||
    roleFilter !== "all" ||
    statusFilter !== "all";

  function handleSearchSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput);
  }

  async function handleStatusChange() {
    if (!statusTarget) {
      return;
    }

    setStatusSaving(true);
    setError(null);

    try {
      await updateUserStatus(statusTarget._id, !statusTarget.isActive);
      setStatusTarget(null);
      await loadUsers();
      void refreshPermissions(dispatch);
    } catch {
      // The API client surfaces the backend message as a toast.
    } finally {
      setStatusSaving(false);
    }
  }

  if (!canViewList) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Access control"
          title="User management"
          description="Create accounts, assign roles, and control who can sign in."
        />
        <AccessDeniedCard
          title="User directory is not enabled for your role"
          description="Your role does not include the component permission required to view users."
          backHref="/dashboard"
          backLabel="Back to dashboard"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Access control"
        title="User management"
        description="Create accounts, assign roles, and control who can sign in to ProScript."
        actions={
          canCreate ? (
            <Link
              href={"/users/new" as Route}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
            >
              <Plus className="size-4" />
              Add user
            </Link>
          ) : null
        }
      />

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-700"
        >
          <AlertCircle className="mt-0.5 size-4.5 shrink-0" />
          <div className="flex-1">{error}</div>
        </div>
      ) : null}

      {canViewCards ? (
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                Total users
              </p>
              <p className="mt-2 text-2xl font-semibold text-slate-950">
                {summary.totalUsers}
              </p>
            </div>
            <span className="rounded-xl bg-slate-100 p-3 text-slate-600">
              <Users className="size-5" />
            </span>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                Active
              </p>
              <p className="mt-2 text-2xl font-semibold text-slate-950">
                {activeCount}
              </p>
            </div>
            <span className="rounded-xl bg-emerald-50 p-3 text-emerald-700">
              <UserCheck className="size-5" />
            </span>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                Inactive
              </p>
              <p className="mt-2 text-2xl font-semibold text-slate-950">
                {inactiveCount}
              </p>
            </div>
            <span className="rounded-xl bg-slate-100 p-3 text-slate-500">
              <UserX className="size-5" />
            </span>
          </div>
        </div>
      </section>
      ) : null}

      {canViewTable ? (
      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <form onSubmit={handleSearchSubmit} className="relative flex-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by name, email, or role"
              className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 text-sm text-slate-950 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
            />
          </form>

          <div className="relative">
            <select
              value={roleFilter}
              onChange={(event) => { setRoleFilter(event.target.value); setPage(1); }}
              className="h-11 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-3.5 pr-10 text-sm text-slate-700 shadow-sm outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 sm:w-auto"
              aria-label="Filter by role"
            >
              <option value="all">All roles</option>
              {roles.map((role) => (
                <option key={role._id} value={role._id}>
                  {role.roleName}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
            />
          </div>

          <div className="relative">
            <select
              value={statusFilter}
              onChange={(event) => { setStatusFilter(event.target.value as StatusFilter); setPage(1); }}
              className="h-11 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-3.5 pr-10 text-sm text-slate-700 shadow-sm outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 sm:w-auto"
              aria-label="Filter by status"
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
            />
          </div>
        </div>

        {loading && users.length === 0 ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 5 }).map((_, index) => (
              <div
                key={index}
                className="h-16 animate-pulse rounded-xl bg-slate-100"
              />
            ))}
          </div>
        ) : users.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<Users className="size-6" />}
              title={hasFilters ? "No users match these filters" : "No users yet"}
              description={hasFilters ? "Try a different name, role, or status." : "Create the first account and assign a role to get started."}
              action={
                hasFilters ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput("");
                      setSearch("");
                      setRoleFilter("all");
                      setStatusFilter("all");
                      setPage(1);
                    }}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
                  >
                    Clear filters
                  </button>
                ) : canCreate ? (
                  <Link
                    href={"/users/new" as Route}
                    className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                  >
                    <Plus className="size-4" />
                    Add user
                  </Link>
                ) : null
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-left">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                  <th className="px-5 py-3">User</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Last login</th>
                  {showActions ? (
                    <th className="px-5 py-3 text-right">Actions</th>
                  ) : null}
                </tr>
              </thead>
              <tbody>
                {users.map((user) => {
                  const isSelf = user._id === currentUser?._id;
                  const selfDeactivation = isSelf && user.isActive;

                  return (
                    <tr
                      key={user._id}
                      className="border-b border-slate-50 last:border-0 hover:bg-slate-50/60"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">
                            {getInitials(user.fullName)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-900">
                              {user.fullName}
                            </p>
                            <p className="truncate text-xs text-slate-500">
                              {user.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                          {getUserRoleName(user)}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge active={user.isActive} />
                      </td>
                      <td className="px-5 py-4 text-sm text-slate-500">
                        {user.lastLogin
                          ? formatDateTime(user.lastLogin)
                          : "Never signed in"}
                      </td>
                      {showActions ? (
                        <td className="px-5 py-4">
                          <div className="flex items-center justify-end gap-1">
                            {canViewDetail ? (
                              <Link
                                href={`/users/${user._id}` as Route}
                                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                                aria-label={`View ${user.fullName}`}
                                title="View user"
                              >
                                <Eye className="size-4" />
                              </Link>
                            ) : null}
                            {canEdit ? (
                              <Link
                                href={`/users/${user._id}/edit` as Route}
                                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                                aria-label={`Edit ${user.fullName}`}
                                title="Edit user"
                              >
                                <Pencil className="size-4" />
                              </Link>
                            ) : null}
                            {canActivate ? (
                              <button
                                type="button"
                                onClick={() => setStatusTarget(user)}
                                disabled={selfDeactivation}
                                className={cn(
                                  "rounded-lg p-2 transition disabled:cursor-not-allowed disabled:opacity-40",
                                  user.isActive
                                    ? "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                                    : "text-rose-600 hover:bg-rose-50 hover:text-rose-700",
                                )}
                                aria-label={
                                  user.isActive
                                    ? `Deactivate ${user.fullName}`
                                    : `Activate ${user.fullName}`
                                }
                                title={
                                  selfDeactivation
                                    ? "You cannot deactivate your own account"
                                    : user.isActive
                                      ? "Deactivate user"
                                      : "Activate user"
                                }
                              >
                                <Power className="size-4" />
                              </button>
                            ) : null}
                          </div>
                        </td>
                      ) : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {users.length > 0 ? (
          <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">
              Showing page {page} of {totalPages} ({totalUsers} result{totalUsers === 1 ? "" : "s"})
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page <= 1 || loading}
                className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                disabled={page >= totalPages || loading}
                className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        ) : null}
      </section>
      ) : null}

      <ConfirmDialog
        open={statusTarget !== null}
        title={
          statusTarget?.isActive ? "Deactivate account?" : "Activate account?"
        }
        description={
          statusTarget?.isActive
            ? `${statusTarget.fullName} will no longer be able to sign in until the account is activated again.`
            : `${statusTarget?.fullName ?? "This user"} will be able to sign in again with their existing password.`
        }
        confirmLabel={statusTarget?.isActive ? "Deactivate" : "Activate"}
        tone={statusTarget?.isActive ? "danger" : "default"}
        loading={statusSaving}
        onConfirm={() => void handleStatusChange()}
        onClose={() => {
          if (!statusSaving) {
            setStatusTarget(null);
          }
        }}
      />
    </div>
  );
}
