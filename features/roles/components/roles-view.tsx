"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import {
  AlertCircle,
  KeyRound,
  Layers3,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  UserCog,
} from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { useHasComponentPermission } from "@/features/permissions/permissions.hooks";
import { getApiErrorMessage, isForbiddenError } from "@/lib/api/errors";
import { cn } from "@/lib/utils/cn";

import { getRolePermissionSummaries, getRoles } from "../roles.api";
import type { ManagedRole, RolePermissionSummary } from "../roles.types";
import {
  getRoleDefaultPageLabel,
  matchesRoleSearch,
  mergeRoleListRows,
} from "../roles.utils";

export function RolesView() {
  const canViewCards = useHasComponentPermission(
    "role_management",
    "role_cards",
  );
  const canViewTable = useHasComponentPermission(
    "role_management",
    "role_table",
  );
  const canViewList = canViewCards || canViewTable;
  const canCreate = useHasComponentPermission("role_management", "add_role");
  const canManage = useHasComponentPermission(
    "role_management",
    "role_actions",
  );
  const showActions = canManage;

  const [roles, setRoles] = useState<ManagedRole[]>([]);
  const [summaries, setSummaries] = useState<RolePermissionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const applyResults = useCallback(
    (
      rolesResult: PromiseSettledResult<ManagedRole[]>,
      summariesResult: PromiseSettledResult<RolePermissionSummary[]>,
    ) => {
      if (rolesResult.status === "fulfilled") {
        setRoles(rolesResult.value);
        setError(null);
      } else {
        setRoles([]);
        setError(
          isForbiddenError(rolesResult.reason)
            ? "Your role does not include access to the role directory."
            : getApiErrorMessage(rolesResult.reason),
        );
      }

      setSummaries(
        summariesResult.status === "fulfilled" ? summariesResult.value : [],
      );

      setLoading(false);
    },
    [],
  );

  useEffect(() => {
    if (!canViewList) {
      return;
    }

    let cancelled = false;

    void Promise.allSettled([
      getRoles(),
      getRolePermissionSummaries(),
    ]).then(([rolesResult, summariesResult]) => {
      if (!cancelled) {
        applyResults(rolesResult, summariesResult);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [applyResults, canViewList]);

  const rows = useMemo(
    () => mergeRoleListRows(roles, summaries),
    [roles, summaries],
  );

  const filteredRows = useMemo(
    () => rows.filter((role) => matchesRoleSearch(role, search)),
    [rows, search],
  );

  const configuredCount = rows.filter(
    (role) => role.permissionConfigured,
  ).length;
  const pendingCount = rows.length - configuredCount;

  if (!canViewList) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Administration"
          title="Roles & permissions"
          description="Create roles and decide which menus and components each role can use."
        />
        <AccessDeniedCard
          title="Role management is not enabled for your role"
          description="Your role does not include the component permission required to view roles."
          backHref="/dashboard"
          backLabel="Back to dashboard"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="Roles & permissions"
        description="Create roles, choose their default landing page, and toggle the components each role can use."
        actions={
          canCreate ? (
            <Link
              href={"/roles/new" as Route}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
            >
              <Plus className="size-4" />
              Add role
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
                Total roles
              </p>
              <p className="mt-2 text-2xl font-semibold text-slate-950">
                {rows.length}
              </p>
            </div>
            <span className="rounded-xl bg-slate-100 p-3 text-slate-600">
              <UserCog className="size-5" />
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                Permissions configured
              </p>
              <p className="mt-2 text-2xl font-semibold text-slate-950">
                {configuredCount}
              </p>
            </div>
            <span className="rounded-xl bg-emerald-50 p-3 text-emerald-700">
              <ShieldCheck className="size-5" />
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                Needs setup
              </p>
              <p className="mt-2 text-2xl font-semibold text-slate-950">
                {pendingCount}
              </p>
            </div>
            <span className="rounded-xl bg-amber-50 p-3 text-amber-600">
              <Layers3 className="size-5" />
            </span>
          </div>
        </div>
      </section>
      ) : null}

      {canViewTable ? (
      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-4">
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search roles by name, description, or default page"
              className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 text-sm text-slate-950 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
            />
          </div>
        </div>

        {loading && roles.length === 0 ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-16 animate-pulse rounded-xl bg-slate-100"
              />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<UserCog className="size-6" />}
              title="No roles yet"
              description="Create a role and choose the components it can use."
              action={
                canCreate ? (
                  <Link
                    href={"/roles/new" as Route}
                    className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                  >
                    <Plus className="size-4" />
                    Add role
                  </Link>
                ) : null
              }
            />
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<Search className="size-6" />}
              title="No roles match this search"
              description="Try a different role name, description, or default page."
              action={
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
                >
                  Clear search
                </button>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Description</th>
                  <th className="px-5 py-3">Default page</th>
                  <th className="px-5 py-3">Permissions</th>
                  <th className="px-5 py-3">Status</th>
                  {showActions ? (
                    <th className="px-5 py-3 text-right">Actions</th>
                  ) : null}
                </tr>
              </thead>
              <tbody>
                {filteredRows.map((role) => (
                  <tr
                    key={role._id}
                    className="border-b border-slate-50 last:border-0 hover:bg-slate-50/60"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                          <KeyRound className="size-4.5" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {role.roleName}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {role.isSystem ? "System role" : "Custom role"}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="max-w-[18rem] px-5 py-4 text-sm text-slate-500">
                      <span className="line-clamp-2">
                        {role.description?.trim() || "—"}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {getRoleDefaultPageLabel(role)}
                    </td>

                    <td className="px-5 py-4">
                      {role.isLocked ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-100">
                          <ShieldCheck className="size-3" />
                          Full access
                        </span>
                      ) : role.permissionConfigured ? (
                        <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                          {role.permissionCount} permission
                          {role.permissionCount === 1 ? "" : "s"}
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-100">
                          Not configured
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge active={role.isActive} />
                    </td>

                    {showActions ? (
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1">
                          <Link
                            href={`/roles/${role._id}/edit` as Route}
                            className={cn(
                              "rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900",
                            )}
                            aria-label={`Edit ${role.roleName}`}
                            title="Edit role & permissions"
                          >
                            <Pencil className="size-4" />
                          </Link>
                        </div>
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {filteredRows.length > 0 ? (
          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
            <span>
              Showing {filteredRows.length} of {rows.length} roles
            </span>
            <span>
              {configuredCount} configured · {pendingCount} pending
            </span>
          </div>
        ) : null}
      </section>
      ) : null}
    </div>
  );
}
