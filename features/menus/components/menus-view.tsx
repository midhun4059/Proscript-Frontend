"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import {
  AlertCircle,
  ChevronDown,
  CornerDownRight,
  Eye,
  FolderTree,
  LayoutList,
  Pencil,
  Plus,
  Power,
  Search,
  ShieldAlert,
} from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { ModuleIcon } from "@/components/ui/module-icon";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { refreshPermissions } from "@/features/auth/auth.actions";
import { useHasComponentPermission } from "@/features/permissions/permissions.hooks";
import { getApiErrorMessage, isForbiddenError } from "@/lib/api/errors";
import { cn } from "@/lib/utils/cn";
import { useAppDispatch } from "@/store/hooks";

import { getMenus, getMenusList, updateMenuStatus } from "../menus.api";
import type { ManagedMenu, MenuType, MenusSummary } from "../menus.types";
import { getActiveChildCount, getMenuTypeLabel } from "../menus.utils";

type TypeFilter = "all" | MenuType;
type StatusFilter = "all" | "active" | "inactive";

const PAGE_LIMIT = 10;

export function MenusView() {
  const dispatch = useAppDispatch();
  const canViewTable = useHasComponentPermission(
    "menu_management",
    "menu_table",
  );
  const canViewCards = useHasComponentPermission(
    "menu_management",
    "menu_cards",
  );
  const canViewList = canViewTable || canViewCards;
  const canManage = canViewTable;
  const showActions = canViewTable;
  const canCreate = useHasComponentPermission("menu_management", "add_menu");

  const [menus, setMenus] = useState<ManagedMenu[]>([]);
  const [allMenus, setAllMenus] = useState<ManagedMenu[]>([]);
  const [summary, setSummary] = useState<MenusSummary>({
    totalMenus: 0,
    activeMenus: 0,
    inactiveMenus: 0,
    primaryMenus: 0,
    secondaryMenus: 0,
  });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalMenus, setTotalMenus] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const [statusTarget, setStatusTarget] = useState<ManagedMenu | null>(null);
  const [statusSaving, setStatusSaving] = useState(false);

  const loadMenus = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getMenusList({
        page,
        limit: PAGE_LIMIT,
        search: search.trim() || undefined,
        menuType: typeFilter === "all" ? undefined : typeFilter,
        isActive: statusFilter === "all" ? undefined : statusFilter === "active",
      });
      setMenus(result.menus);
      setTotalPages(result.pagination.totalPages || 1);
      setTotalMenus(result.pagination.totalMenus);
      if (result.summary) {
        setSummary(result.summary);
      } else {
        setSummary((current) => ({ ...current, totalMenus: result.pagination.totalMenus }));
      }
      setError(null);
    } catch (reason) {
      setMenus([]);
      setError(
        isForbiddenError(reason)
          ? "Your role does not include access to view menu management."
          : getApiErrorMessage(reason),
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, typeFilter]);

  useEffect(() => {
    if (!canViewList) {
      return;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetches remote data on filter/page changes.
    void loadMenus();
  }, [canViewList, loadMenus]);

  useEffect(() => {
    if (!canViewList) {
      return;
    }

    let cancelled = false;
    void getMenus()
      .then((result) => {
        if (!cancelled) setAllMenus(result);
      })
      .catch(() => {
        if (!cancelled) setAllMenus([]);
      });

    return () => {
      cancelled = true;
    };
  }, [canViewList]);

  const primaryCount = summary.primaryMenus ?? 0;
  const secondaryCount = summary.secondaryMenus ?? 0;
  const inactiveCount = summary.inactiveMenus;
  const hasFilters =
    search.trim().length > 0 ||
    typeFilter !== "all" ||
    statusFilter !== "all";

  function requestStatusChange(menu: ManagedMenu) {
    if (
      menu.isActive &&
      getActiveChildCount(allMenus, menu._id) > 0
    ) {
      return;
    }
    setStatusTarget(menu);
  }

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

    try {
      await updateMenuStatus(statusTarget._id, !statusTarget.isActive);
      setStatusTarget(null);
      await loadMenus();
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
          eyebrow="Administration"
          title="Menu management"
          description="Create primary menus, sub menus, and the components inside them."
        />
        <AccessDeniedCard
          title="Menu management is not enabled for your role"
          description="Your role does not include the component permission required to view menus."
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
        title="Menu management"
        description="Create primary menus, sub menus, and the components that control access inside each menu."
        actions={
          canCreate ? (
            <Link
              href={"/menus/new" as Route}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
            >
              <Plus className="size-4" />
              Add menu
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
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                Total menus
              </p>
              <p className="mt-2 text-2xl font-semibold text-slate-950">
                {summary.totalMenus}
              </p>
            </div>
            <span className="rounded-xl bg-slate-100 p-3 text-slate-600">
              <LayoutList className="size-5" />
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                Primary
              </p>
              <p className="mt-2 text-2xl font-semibold text-slate-950">
                {primaryCount}
              </p>
            </div>
            <span className="rounded-xl bg-teal-50 p-3 text-teal-700">
              <FolderTree className="size-5" />
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                Sub menus
              </p>
              <p className="mt-2 text-2xl font-semibold text-slate-950">
                {secondaryCount}
              </p>
            </div>
            <span className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
              <CornerDownRight className="size-5" />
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
            <span className="rounded-xl bg-rose-50 p-3 text-rose-600">
              <ShieldAlert className="size-5" />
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
              placeholder="Search by menu name, key, or URL"
              className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 text-sm text-slate-950 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
            />
          </form>

          <div className="relative">
            <select
              value={typeFilter}
              onChange={(event) => {
                setTypeFilter(event.target.value as TypeFilter);
                setPage(1);
              }}
              className="h-11 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-3.5 pr-10 text-sm text-slate-700 shadow-sm outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 sm:w-auto"
              aria-label="Filter by menu type"
            >
              <option value="all">All types</option>
              <option value="primary">Primary menus</option>
              <option value="secondary">Sub menus</option>
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
            />
          </div>

          <div className="relative">
            <select
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value as StatusFilter);
                setPage(1);
              }}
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

        {loading && menus.length === 0 ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 5 }).map((_, index) => (
              <div
                key={index}
                className="h-16 animate-pulse rounded-xl bg-slate-100"
              />
            ))}
          </div>
        ) : menus.length === 0 && !hasFilters ? (
          <div className="p-5">
            <EmptyState
              icon={<FolderTree className="size-6" />}
              title="No menus yet"
              description="Create the first primary menu and add its components to make it available to roles."
              action={
                canCreate ? (
                  <Link
                    href={"/menus/new" as Route}
                    className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                  >
                    <Plus className="size-4" />
                    Add menu
                  </Link>
                ) : null
              }
            />
          </div>
        ) : menus.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<Search className="size-6" />}
              title="No menus match these filters"
              description="Try a different name, menu type, or status."
              action={
                hasFilters ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput("");
                      setSearch("");
                      setTypeFilter("all");
                      setStatusFilter("all");
                      setPage(1);
                    }}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
                  >
                    Clear filters
                  </button>
                ) : null
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                  <th className="w-16 px-5 py-3">S No</th>
                  <th className="px-5 py-3">Menu</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3">Components</th>
                  <th className="px-5 py-3">Status</th>
                  {showActions ? (
                    <th className="px-5 py-3 text-right">Actions</th>
                  ) : null}
                </tr>
              </thead>
              <tbody>
                {menus.map((menu, index) => {
                  const nested = menu.menuType === "secondary";
                  const activeChildren = getActiveChildCount(allMenus, menu._id);
                  const deactivationBlocked = menu.isActive && activeChildren > 0;
                  const menuComponents = menu.components ?? [];
                  const componentNames = menuComponents
                    .map((component) => component.componentName)
                    .join(", ");

                  return (
                    <tr
                      key={menu._id}
                      className="border-b border-slate-50 last:border-0 hover:bg-slate-50/60"
                    >
                      <td className="px-5 py-4 text-sm font-medium tabular-nums text-slate-400">
                        {index + 1}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                            <ModuleIcon
                              name={menu.moduleIcon}
                              className="size-4.5"
                            />
                          </span>
                          <p className="min-w-0 truncate text-sm font-semibold text-slate-900">
                            {menu.moduleName}
                          </p>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={cn(
                            "inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold",
                            nested
                              ? "bg-indigo-50 text-indigo-700"
                              : "bg-teal-50 text-teal-700",
                          )}
                        >
                          {getMenuTypeLabel(menu.menuType)}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600"
                          title={componentNames || "No components"}
                        >
                          {menuComponents.length}
                          {menuComponents.length === 1
                            ? " component"
                            : " components"}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge active={menu.isActive} />
                      </td>
                      {showActions ? (
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1">
                          <Link
                            href={`/menus/${menu._id}` as Route}
                            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                            aria-label={`View ${menu.moduleName}`}
                            title="View menu"
                          >
                            <Eye className="size-4" />
                          </Link>
                          {canManage ? (
                            <Link
                              href={`/menus/${menu._id}/edit` as Route}
                              className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                              aria-label={`Edit ${menu.moduleName}`}
                              title="Edit menu"
                            >
                              <Pencil className="size-4" />
                            </Link>
                          ) : null}
                          {canManage ? (
                            <button
                              type="button"
                              onClick={() => requestStatusChange(menu)}
                              disabled={deactivationBlocked}
                              className={cn(
                                "rounded-lg p-2 transition disabled:cursor-not-allowed disabled:opacity-40",
                                menu.isActive
                                  ? "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                                  : "text-rose-600 hover:bg-rose-50 hover:text-rose-700",
                              )}
                              aria-label={
                                menu.isActive
                                  ? `Deactivate ${menu.moduleName}`
                                  : `Activate ${menu.moduleName}`
                              }
                              title={
                                deactivationBlocked
                                  ? `Deactivate its ${activeChildren} active sub menu${
                                      activeChildren === 1 ? "" : "s"
                                    } first`
                                  : menu.isActive
                                    ? "Deactivate menu"
                                    : "Activate menu"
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

        {menus.length > 0 ? (
          <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">
              Showing page {page} of {totalPages} ({totalMenus} result{totalMenus === 1 ? "" : "s"})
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
          statusTarget?.isActive ? "Deactivate menu?" : "Activate menu?"
        }
        description={
          statusTarget?.isActive
            ? `${statusTarget.moduleName} will be hidden from navigation for every role until it is activated again. Its components and role permissions are kept.`
            : `${statusTarget?.moduleName ?? "This menu"} will become available again to roles that have its components enabled.`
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
