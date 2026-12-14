"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import {
  AlertCircle,
  ArrowLeft,
  LoaderCircle,
  Power,
  ShieldAlert,
} from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { refreshPermissions } from "@/features/auth/auth.actions";
import { useHasComponentPermission } from "@/features/permissions/permissions.hooks";
import { getApiErrorMessage } from "@/lib/api/errors";
import { useAppDispatch } from "@/store/hooks";
import { cn } from "@/lib/utils/cn";

import {
  deleteMenuComponent,
  getComponentDeletionImpact,
  getMenuById,
  getMenus,
  updateMenu,
  updateMenuStatus,
} from "../menus.api";
import type {
  ComponentDeletionImpact,
  ManagedMenu,
  MenuComponent,
} from "../menus.types";
import { getActiveChildCount, toMenuPayload } from "../menus.utils";
import type { MenuFormValues } from "../menus.validation";
import { MenuForm } from "./menu-form";

type MenuEditViewProps = {
  menuId: string;
};

function getMenuDefaults(menu: ManagedMenu): Partial<MenuFormValues> {
  return {
    moduleName: menu.moduleName,
    moduleKey: menu.moduleKey,
    moduleUrl: menu.moduleUrl ?? "",
    moduleIcon: menu.moduleIcon ?? "menu",
    menuType: menu.menuType,
    parentModuleId: menu.parentModuleId ?? "",
    moduleOrder: String(menu.moduleOrder),
    components: menu.components.map((component) => ({
      _id: component._id,
      componentName: component.componentName,
      componentKey: component.componentKey,
      componentOrder: String(component.componentOrder),
    })),
  };
}

export function MenuEditView({ menuId }: MenuEditViewProps) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const canManage = useHasComponentPermission(
    "menu_management",
    "menu_table",
  );

  const [menu, setMenu] = useState<ManagedMenu | null>(null);
  const [menus, setMenus] = useState<ManagedMenu[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [statusOpen, setStatusOpen] = useState(false);
  const [statusSaving, setStatusSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<MenuComponent | null>(null);
  const [deleteImpact, setDeleteImpact] =
    useState<ComponentDeletionImpact | null>(null);
  const [impactLoading, setImpactLoading] = useState(false);
  const [impactError, setImpactError] = useState<string | null>(null);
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
    if (!canManage) {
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
  }, [applyResults, canManage, menuId]);

  function handleRetry() {
    setLoading(true);
    setLoadError(null);

    void Promise.allSettled([getMenuById(menuId), getMenus()]).then(
      ([menuResult, menusResult]) => {
        applyResults(menuResult, menusResult);
      },
    );
  }

  async function handleSubmit(values: MenuFormValues) {
    if (!menu) {
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      await updateMenu(menu._id, toMenuPayload(values));
      void refreshPermissions(dispatch);
      router.push("/menus" as Route);
    } catch (error) {
      setSubmitError(getApiErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  function handleCancel() {
    if (window.history.length > 1) {
      router.back();
      return;
    }

    router.push(`/menus/${menuId}` as Route);
  }

  async function handleStatusChange() {
    if (!menu) {
      return;
    }

    setStatusSaving(true);

    try {
      const updated = await updateMenuStatus(menu._id, !menu.isActive);
      setMenu((current) =>
        current
          ? { ...current, ...updated, components: current.components }
          : current,
      );
      setStatusOpen(false);
      void refreshPermissions(dispatch);
    } catch {
      // The API client surfaces the backend message as a toast.
    } finally {
      setStatusSaving(false);
    }
  }

  async function requestComponentDelete(component: {
    _id?: string;
    componentName: string;
    componentKey: string;
    componentOrder: string;
  }) {
    if (!component._id || !menu) {
      return;
    }

    const target: MenuComponent = {
      _id: component._id,
      componentName: component.componentName,
      componentKey: component.componentKey,
      componentOrder: Number(component.componentOrder) || 0,
    };

    setDeleteTarget(target);
    setDeleteImpact(null);
    setImpactError(null);
    setImpactLoading(true);

    try {
      const impact = await getComponentDeletionImpact(menu._id, component._id);
      setDeleteImpact(impact);
    } catch (error) {
      setImpactError(getApiErrorMessage(error));
    } finally {
      setImpactLoading(false);
    }
  }

  function closeDeleteDialog() {
    if (deleteSaving || impactLoading) {
      return;
    }

    setDeleteTarget(null);
    setDeleteImpact(null);
    setImpactError(null);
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
      setImpactError(null);
      void refreshPermissions(dispatch);
    } catch {
      // The API client surfaces the backend message as a toast.
    } finally {
      setDeleteSaving(false);
    }
  }

  const activeChildren = menu ? getActiveChildCount(menus, menu._id) : 0;
  const deactivationBlocked = menu?.isActive === true && activeChildren > 0;

  if (!canManage) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Administration"
          title="Edit menu"
          description="Update the menu details and its components."
        />
        <AccessDeniedCard
          title="Editing menus is not enabled for your role"
          description="Your role does not include the menu-table component permission."
          backHref={`/menus/${menuId}`}
          backLabel="Back to menu"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        href={`/menus/${menuId}` as Route}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900"
      >
        <ArrowLeft className="size-4" />
        Back to menu
      </Link>

      <PageHeader
        eyebrow="Administration"
        title={menu ? `Edit ${menu.moduleName}` : "Edit menu"}
        description="Update the menu details, add components, and adjust their order."
      />

      {loading ? (
        <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-16 text-sm text-slate-500 shadow-sm">
          <LoaderCircle className="size-5 animate-spin text-teal-600" />
          Loading menu...
        </div>
      ) : !menu ? (
        <div className="space-y-4">
          <div
            role="alert"
            className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-700"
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
      ) : (
        <div className="grid gap-5 xl:grid-cols-[1.35fr_0.65fr]">
          <section>
            <MenuForm
              key={`${menu._id}-${menu.updatedAt ?? ""}-${menu.components.length}`}
              mode="edit"
              menus={menus}
              menuId={menu._id}
              defaultValues={getMenuDefaults(menu)}
              submitting={submitting}
              error={submitError}
              onSubmit={handleSubmit}
              onCancel={handleCancel}
              onDeleteComponent={(component) => void requestComponentDelete(component)}
              deletingComponentId={
                impactLoading || deleteSaving ? deleteTarget?._id ?? null : null
              }
            />
          </section>

          <aside className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-sm font-semibold text-slate-950">
                Current menu
              </h2>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-xs text-slate-400">Key</dt>
                  <dd className="truncate font-mono text-xs text-slate-700">
                    {menu.moduleKey}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-xs text-slate-400">URL</dt>
                  <dd className="truncate font-mono text-xs text-slate-700">
                    {menu.moduleUrl ?? "—"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-xs text-slate-400">Components</dt>
                  <dd className="text-xs font-semibold text-slate-700">
                    {(menu.components ?? []).length}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-xs text-slate-400">Status</dt>
                  <dd>
                    <StatusBadge active={menu.isActive} />
                  </dd>
                </div>
              </dl>

              <button
                type="button"
                onClick={() => setStatusOpen(true)}
                disabled={deactivationBlocked}
                className={
                  menu.isActive
                    ? "mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-sm font-semibold text-rose-600 shadow-sm transition hover:border-rose-300 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                    : "mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                }
                title={
                  deactivationBlocked
                    ? `Deactivate its ${activeChildren} active sub menu${
                        activeChildren === 1 ? "" : "s"
                      } first`
                    : undefined
                }
              >
                <Power className="size-4" />
                {menu.isActive ? "Deactivate menu" : "Activate menu"}
              </button>

              {deactivationBlocked ? (
                <p className="mt-3 rounded-lg border border-dashed border-amber-200 bg-amber-50/60 px-3 py-2 text-xs leading-5 text-amber-700">
                  Deactivate the {activeChildren} active sub menu
                  {activeChildren === 1 ? "" : "s"} inside this menu first.
                </p>
              ) : null}
            </div>

            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-sm leading-6 text-slate-500 shadow-sm">
              Deleting a saved component checks which roles have it enabled
              before removal. Unsaved components can be removed from the form
              directly.
            </div>
          </aside>
        </div>
      )}

      <ConfirmDialog
        open={statusOpen}
        title={menu?.isActive ? "Deactivate menu?" : "Activate menu?"}
        description={
          menu?.isActive
            ? `${menu.moduleName} will be hidden from navigation for every role until it is activated again. Its components and role permissions are kept.`
            : `${menu?.moduleName ?? "This menu"} will become available again to roles that have its components enabled.`
        }
        confirmLabel={menu?.isActive ? "Deactivate" : "Activate"}
        tone={menu?.isActive ? "danger" : "default"}
        loading={statusSaving}
        onConfirm={() => void handleStatusChange()}
        onClose={() => {
          if (!statusSaving) {
            setStatusOpen(false);
          }
        }}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete component?"
        description={
          impactLoading
            ? "Checking which roles currently have this component enabled..."
            : impactError
              ? "The deletion impact could not be loaded. Close this dialog and try again."
              : deleteImpact
                ? deleteImpact.affectedPermissionCount > 0
                  ? `${deleteImpact.component.componentName} is enabled for ${deleteImpact.affectedRoleCount} role${
                      deleteImpact.affectedRoleCount === 1 ? "" : "s"
                    }. Deleting it also removes ${deleteImpact.affectedPermissionCount} role permission record${
                      deleteImpact.affectedPermissionCount === 1 ? "" : "s"
                    }.`
                  : `${deleteImpact.component.componentName} is not enabled for any role yet.`
                : "This component will be removed from the menu."
        }
        confirmLabel="Delete component"
        tone="danger"
        loading={impactLoading || deleteSaving}
        confirmDisabled={impactLoading || Boolean(impactError) || !deleteImpact}
        onConfirm={() => void handleComponentDelete()}
        onClose={closeDeleteDialog}
      >
        {deleteTarget ? (
          <div className="space-y-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                Component
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-800">
                {deleteTarget.componentName}
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                {deleteTarget.componentKey}
              </p>
            </div>

            {impactLoading ? (
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-500">
                <LoaderCircle className="size-4 animate-spin text-teal-600" />
                Loading affected roles...
              </div>
            ) : impactError ? (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm leading-6 text-rose-700"
              >
                {impactError}
              </div>
            ) : deleteImpact ? (
              <div className="rounded-xl border border-slate-200 bg-white">
                <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-3.5 py-3">
                  <p className="text-sm font-medium text-slate-800">
                    Roles with this component enabled
                  </p>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                    {deleteImpact.affectedRoleCount}
                  </span>
                </div>

                {deleteImpact.affectedRoles.length > 0 ? (
                  <ul className="max-h-48 divide-y divide-slate-100 overflow-y-auto">
                    {deleteImpact.affectedRoles.map((role, index) => (
                      <li
                        key={role.roleId ?? `${role.roleName ?? "role"}-${index}`}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm text-slate-700">
                            {role.roleName ?? "Unknown role"}
                          </p>
                        </div>
                        <span
                          className={cn(
                            "inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-semibold",
                            role.isEnabled === false
                              ? "bg-slate-100 text-slate-500"
                              : "bg-emerald-50 text-emerald-700",
                          )}
                        >
                          {role.isEnabled === false ? "Disabled" : "Enabled"}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="px-3.5 py-3 text-sm text-slate-500">
                    No roles currently have this component enabled.
                  </p>
                )}
              </div>
            ) : null}

            {!impactLoading && !impactError && deleteImpact ? (
              <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs leading-5 text-amber-800">
                <ShieldAlert className="mt-0.5 size-4 shrink-0" />
                <p>
                  This action cannot be undone. The component will be removed
                  from the menu and its related permission records will be
                  deleted.
                </p>
              </div>
            ) : null}
          </div>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}
