"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  CornerDownRight,
  Eye,
  FolderTree,
  Hash,
  Link2,
  ListChecks,
  LoaderCircle,
  Pencil,
  Trash2,
} from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { useHasComponentPermission } from "@/features/permissions/permissions.hooks";
import { getApiErrorMessage } from "@/lib/api/errors";
import { cn } from "@/lib/utils/cn";
import { formatDateTime } from "@/lib/utils/format";

import {
  deleteMenuComponent,
  getComponentDeletionImpact,
  getMenuById,
  getMenus,
} from "../menus.api";
import type {
  ComponentDeletionImpact,
  ManagedMenu,
  MenuComponent,
} from "../menus.types";
import {
  getChildren,
  getMenuTypeLabel,
  getParentMenuName,
} from "../menus.utils";

type MenuDetailViewProps = {
  menuId: string;
};

export function MenuDetailView({ menuId }: MenuDetailViewProps) {
  const canViewTable = useHasComponentPermission(
    "menu_management",
    "menu_table",
  );
  const canViewCards = useHasComponentPermission(
    "menu_management",
    "menu_cards",
  );
  const canView = canViewTable || canViewCards;
  const canManage = canViewTable;

  const [menu, setMenu] = useState<ManagedMenu | null>(null);
  const [menus, setMenus] = useState<ManagedMenu[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<MenuComponent | null>(null);
  const [deleteImpact, setDeleteImpact] =
    useState<ComponentDeletionImpact | null>(null);
  const [impactLoading, setImpactLoading] = useState(false);
  const [deleteSaving, setDeleteSaving] = useState(false);

  const applyResults = useCallback(
    (
      menuResult: PromiseSettledResult<ManagedMenu>,
      menusResult: PromiseSettledResult<ManagedMenu[]>,
    ) => {
      if (menuResult.status === "fulfilled") {
        setMenu(menuResult.value);
        setLoadError(null);
      } else {
        setMenu(null);
        setLoadError(getApiErrorMessage(menuResult.reason));
      }

      if (menusResult.status === "fulfilled") {
        setMenus(menusResult.value);
      } else {
        setMenus([]);
      }

      setLoading(false);
    },
    [],
  );

  useEffect(() => {
    if (!canView) {
      return;
    }

    let cancelled = false;

    void Promise.allSettled([getMenuById(menuId), getMenus()]).then(
      ([menuResult, menusResult]) => {
        if (!cancelled) {
          applyResults(menuResult, menusResult);
        }
      },
    );

    return () => {
      cancelled = true;
    };
  }, [applyResults, canView, menuId]);

  function handleRetry() {
    setLoading(true);
    setLoadError(null);

    void Promise.allSettled([getMenuById(menuId), getMenus()]).then(
      ([menuResult, menusResult]) => {
        applyResults(menuResult, menusResult);
      },
    );
  }

  async function requestComponentDelete(component: MenuComponent) {
    if (!component._id || !menu) {
      return;
    }

    setDeleteTarget(component);
    setDeleteImpact(null);
    setImpactLoading(true);

    try {
      const impact = await getComponentDeletionImpact(menu._id, component._id);
      setDeleteImpact(impact);
    } catch {
      setDeleteTarget(null);
    } finally {
      setImpactLoading(false);
    }
  }

  async function handleComponentDelete() {
    if (!deleteTarget?._id || !menu) {
      return;
    }

    setDeleteSaving(true);

    try {
      await deleteMenuComponent(menu._id, deleteTarget._id);
      setMenu((current) =>
        current
          ? {
              ...current,
              components: current.components.filter(
                (component) => component._id !== deleteTarget._id,
              ),
            }
          : current,
      );
      setDeleteTarget(null);
      setDeleteImpact(null);
    } catch {
      // The API client surfaces the backend message as a toast.
    } finally {
      setDeleteSaving(false);
    }
  }

  if (!canView) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Administration"
          title="Menu details"
          description="Review the menu, its components, and its sub menus."
        />
        <AccessDeniedCard
          title="Menu details are not enabled for your role"
          description="Your role does not include the component permission required to view menus."
          backHref="/menus"
          backLabel="Back to menus"
        />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-16 text-sm text-slate-500 shadow-sm">
        <LoaderCircle className="size-5 animate-spin text-teal-600" />
        Loading menu...
      </div>
    );
  }

  if (!menu) {
    return (
      <div className="space-y-5">
        <Link
          href={"/menus" as Route}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900"
        >
          <ArrowLeft className="size-4" />
          Back to menus
        </Link>
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-4 text-sm leading-6 text-rose-700"
        >
          <AlertCircle className="mt-0.5 size-4.5 shrink-0" />
          <div className="flex-1">
            {loadError ?? "This menu could not be loaded."}
          </div>
        </div>
        <button
          type="button"
          onClick={handleRetry}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
        >
          Try again
        </button>
      </div>
    );
  }

  const children = getChildren(menus, menu._id);
  const menuComponents = menu.components ?? [];

  return (
    <div className="space-y-6">
      <Link
        href={"/menus" as Route}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900"
      >
        <ArrowLeft className="size-4" />
        Back to menus
      </Link>

      <PageHeader
        eyebrow="Administration"
        title={menu.moduleName}
        description="Review the menu hierarchy, its components, and the roles affected by changes."
        actions={
          canManage ? (
            <Link
              href={`/menus/${menu._id}/edit` as Route}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
            >
              <Pencil className="size-4" />
              Edit menu
            </Link>
          ) : null
        }
      />

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
          <FolderTree className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-mono text-xs text-slate-500">
            {menu.moduleKey}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold",
                menu.menuType === "secondary"
                  ? "bg-indigo-50 text-indigo-700"
                  : "bg-teal-50 text-teal-700",
              )}
            >
              {getMenuTypeLabel(menu.menuType)}
            </span>
            <StatusBadge active={menu.isActive} />
          </div>
        </div>
        {menu.moduleUrl ? (
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-3 py-1.5 font-mono text-[11px] text-slate-500">
            <Link2 className="size-3.5" />
            {menu.moduleUrl}
          </span>
        ) : null}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-950">Menu details</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-start gap-3">
              <Hash className="mt-0.5 size-4 shrink-0 text-slate-400" />
              <div className="min-w-0">
                <dt className="text-xs text-slate-400">Menu order</dt>
                <dd className="font-medium text-slate-800">
                  {menu.moduleOrder}
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <FolderTree className="mt-0.5 size-4 shrink-0 text-slate-400" />
              <div className="min-w-0">
                <dt className="text-xs text-slate-400">Parent menu</dt>
                <dd className="truncate font-medium text-slate-800">
                  {getParentMenuName(menus, menu)}
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <ListChecks className="mt-0.5 size-4 shrink-0 text-slate-400" />
              <div className="min-w-0">
                <dt className="text-xs text-slate-400">Components</dt>
                <dd className="font-medium text-slate-800">
                  {menuComponents.length}
                </dd>
              </div>
            </div>
          </dl>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-950">Activity</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-start gap-3">
              <CalendarDays className="mt-0.5 size-4 shrink-0 text-slate-400" />
              <div className="min-w-0">
                <dt className="text-xs text-slate-400">Created</dt>
                <dd className="truncate font-medium text-slate-800">
                  {formatDateTime(menu.createdAt)}
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <CalendarDays className="mt-0.5 size-4 shrink-0 text-slate-400" />
              <div className="min-w-0">
                <dt className="text-xs text-slate-400">Last updated</dt>
                <dd className="truncate font-medium text-slate-800">
                  {formatDateTime(menu.updatedAt)}
                </dd>
              </div>
            </div>
          </dl>
          <p className="mt-4 truncate rounded-lg bg-slate-50 px-3 py-2 font-mono text-[11px] text-slate-400">
            {menu._id}
          </p>
        </section>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-950">
              Components
            </h2>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              These are the pieces roles can enable when configuring
              permissions.
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
            {menuComponents.length}
          </span>
        </div>

        {menuComponents.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-500">
            This menu has no components yet. Add them from the edit page.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                  <th className="px-5 py-3">Component</th>
                  <th className="px-5 py-3">Key</th>
                  <th className="px-5 py-3">Order</th>
                  {canManage ? (
                    <th className="px-5 py-3 text-right">Actions</th>
                  ) : null}
                </tr>
              </thead>
              <tbody>
                {[...menuComponents]
                  .sort(
                    (left, right) => left.componentOrder - right.componentOrder,
                  )
                  .map((component) => (
                    <tr
                      key={component._id ?? component.componentKey}
                      className="border-b border-slate-50 last:border-0 hover:bg-slate-50/60"
                    >
                      <td className="px-5 py-4 text-sm font-medium text-slate-800">
                        {component.componentName}
                      </td>
                      <td className="px-5 py-4 font-mono text-xs text-slate-500">
                        {component.componentKey}
                      </td>
                      <td className="px-5 py-4 text-sm text-slate-500">
                        {component.componentOrder}
                      </td>
                      {canManage ? (
                        <td className="px-5 py-4">
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => void requestComponentDelete(component)}
                              disabled={!component._id}
                              className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40"
                              aria-label={`Delete ${component.componentName}`}
                              title="Delete component"
                            >
                              <Trash2 className="size-4" />
                            </button>
                          </div>
                        </td>
                      ) : null}
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {children.length > 0 ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-950">Sub menus</h2>
          <div className="mt-4 space-y-2">
            {children.map((child) => (
              <Link
                key={child._id}
                href={`/menus/${child._id}` as Route}
                className="flex items-center gap-3 rounded-xl border border-slate-100 px-3.5 py-3 transition hover:border-slate-200 hover:bg-slate-50"
              >
                <CornerDownRight className="size-4 shrink-0 text-slate-300" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-800">
                    {child.moduleName}
                  </p>
                  <p className="truncate font-mono text-[11px] text-slate-500">
                    {child.moduleKey}
                  </p>
                </div>
                <StatusBadge active={child.isActive} />
                <Eye className="size-4 shrink-0 text-slate-400" />
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete component?"
        description={
          impactLoading
            ? "Checking which roles use this component..."
            : deleteImpact
              ? deleteImpact.affectedPermissionCount > 0
                ? `${deleteImpact.component.componentName} is enabled for ${deleteImpact.affectedRoleCount} role${
                    deleteImpact.affectedRoleCount === 1 ? "" : "s"
                  }. Deleting it also removes ${deleteImpact.affectedPermissionCount} role permission record${
                    deleteImpact.affectedPermissionCount === 1 ? "" : "s"
                  }. This cannot be undone.`
                : `${deleteImpact.component.componentName} is not enabled for any role yet. Deleting it cannot be undone.`
              : "This component will be removed from the menu."
        }
        confirmLabel="Delete component"
        tone="danger"
        loading={impactLoading || deleteSaving}
        onConfirm={() => void handleComponentDelete()}
        onClose={() => {
          if (!deleteSaving && !impactLoading) {
            setDeleteTarget(null);
            setDeleteImpact(null);
          }
        }}
      />
    </div>
  );
}
