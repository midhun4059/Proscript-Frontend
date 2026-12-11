"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import {
  AlertCircle,
  ArrowLeft,
  LoaderCircle,
  Power,
  ShieldCheck,
} from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { refreshPermissions } from "@/features/auth/auth.actions";
import { useHasComponentPermission } from "@/features/permissions/permissions.hooks";
import { getApiErrorMessage } from "@/lib/api/errors";
import { useAppDispatch } from "@/store/hooks";

import {
  createRolePermissions,
  getRolePermissions,
  updateRole,
  updateRolePermissions,
  updateRoleStatus,
} from "../roles.api";
import type {
  ManagedRole,
  PermissionMatrixMenu,
  PermissionSelection,
  RolePermissionsResponse,
} from "../roles.types";
import {
  buildPermissionsPayload,
  buildRolePayload,
  getDefaultPageOptions,
  getRoleDefaultPageId,
  selectionFromMenus,
  setComponentsEnabled,
} from "../roles.utils";
import type { RoleFormValues } from "../roles.validation";
import { PermissionMatrix } from "./permission-matrix";
import { RolePermissionStats } from "./permission-stats";
import { RoleForm } from "./role-form";

type RoleEditViewProps = {
  roleId: string;
};

function toManagedRole(result: RolePermissionsResponse): ManagedRole {
  return {
    _id: result.role._id,
    roleName: result.role.roleName,
    description: result.role.description,
    defaultPageModuleId: result.role.defaultPageModuleId ?? null,
    isSystem: result.role.isSystem,
    isActive: result.role.isActive ?? true,
  };
}

function selectionChanged(
  menus: PermissionMatrixMenu[],
  selection: PermissionSelection,
  baseline: PermissionSelection,
): boolean {
  return menus.some((menu) =>
    menu.components.some(
      (component) =>
        (selection[component._id] === true) !==
        (baseline[component._id] === true),
    ),
  );
}

export function RoleEditView({ roleId }: RoleEditViewProps) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const canManage = useHasComponentPermission(
    "role_management",
    "role_actions",
  );

  const [role, setRole] = useState<ManagedRole | null>(null);
  const [menus, setMenus] = useState<PermissionMatrixMenu[]>([]);
  const [selection, setSelection] = useState<PermissionSelection>({});
  const [baseline, setBaseline] = useState<PermissionSelection>({});
  const [permissionConfigured, setPermissionConfigured] = useState(false);
  const [locked, setLocked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [statusOpen, setStatusOpen] = useState(false);
  const [statusSaving, setStatusSaving] = useState(false);

  const applyPermissions = useCallback(
    (result: PromiseSettledResult<RolePermissionsResponse>) => {
      if (result.status === "fulfilled") {
        const permissions = selectionFromMenus(result.value.menus);

        setRole(toManagedRole(result.value));
        setMenus(result.value.menus);
        setSelection(permissions);
        setBaseline(permissions);
        setPermissionConfigured(result.value.permissionConfigured);
        setLocked(result.value.isLocked);
        setLoadError(null);
      } else {
        setRole(null);
        setMenus([]);
        setSelection({});
        setBaseline({});
        setLoadError(getApiErrorMessage(result.reason));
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

    void getRolePermissions(roleId)
      .then((result) => {
        if (!cancelled) {
          applyPermissions({ status: "fulfilled", value: result });
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          applyPermissions({ status: "rejected", reason: error });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [applyPermissions, canManage, roleId]);

  function handleRetry() {
    setLoading(true);
    setLoadError(null);

    void getRolePermissions(roleId)
      .then((result) =>
        applyPermissions({ status: "fulfilled", value: result }),
      )
      .catch((error: unknown) =>
        applyPermissions({ status: "rejected", reason: error }),
      );
  }

  const defaultPageOptions = useMemo(() => {
    const options = getDefaultPageOptions(menus);

    if (!role) {
      return options;
    }

    const currentDefaultPageId = getRoleDefaultPageId(role);

    if (
      currentDefaultPageId.length > 0 &&
      !options.some((option) => option.value === currentDefaultPageId)
    ) {
      options.push({
        value: currentDefaultPageId,
        label: "Current default page (unavailable)",
      });
    }

    return options;
  }, [menus, role]);

  async function handleSubmit(values: RoleFormValues) {
    if (!role) {
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    let savedRole: ManagedRole | null = null;

    try {
      savedRole = await updateRole(role._id, buildRolePayload(values));
      setRole(savedRole);

      if (!permissionConfigured) {
        await createRolePermissions(role._id, {
          permissions: buildPermissionsPayload(menus, selection),
        });
        setPermissionConfigured(true);
      } else if (selectionChanged(menus, selection, baseline)) {
        await updateRolePermissions(role._id, {
          permissions: buildPermissionsPayload(menus, selection),
        });
      }

      setBaseline(selection);
      void refreshPermissions(dispatch);
      router.push("/roles" as Route);
    } catch (error) {
      const message = getApiErrorMessage(error);

      setSubmitError(
        savedRole
          ? `${message} The role details were saved, but the permissions were not. Review the permissions and save again.`
          : message,
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleCancel() {
    router.push("/roles" as Route);
  }

  async function handleStatusChange() {
    if (!role) {
      return;
    }

    setStatusSaving(true);

    try {
      const updated = await updateRoleStatus(role._id, !role.isActive);
      setRole((current) =>
        current ? { ...current, ...updated } : current,
      );
      setStatusOpen(false);
      void refreshPermissions(dispatch);
    } catch {
      // The API client surfaces the backend message as a toast.
    } finally {
      setStatusSaving(false);
    }
  }

  if (!canManage) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Administration"
          title="Edit role"
          description="Update the role details and its component permissions."
        />
        <AccessDeniedCard
          title="Editing roles is not enabled for your role"
          description="Your role does not include the role-actions component permission."
          backHref="/roles"
          backLabel="Back to roles"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        href={"/roles" as Route}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900"
      >
        <ArrowLeft className="size-4" />
        Back to roles
      </Link>

      <PageHeader
        eyebrow="Administration"
        title={role ? `Edit ${role.roleName}` : "Edit role"}
        description="Update the role details, its default landing page, and the components it can use. Changes are saved together."
      />

      {loading ? (
        <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-16 text-sm text-slate-500 shadow-sm">
          <LoaderCircle className="size-5 animate-spin text-teal-600" />
          Loading role and permissions...
        </div>
      ) : !role ? (
        <div className="space-y-4">
          <div
            role="alert"
            className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-700"
          >
            <AlertCircle className="mt-0.5 size-4.5 shrink-0" />
            <div className="flex-1">
              {loadError ?? "This role could not be loaded."}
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
      ) : locked ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 px-6 py-10 text-center shadow-sm">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-white text-emerald-600 shadow-sm ring-1 ring-emerald-100">
            <ShieldCheck className="size-6" />
          </span>
          <h2 className="mt-4 text-lg font-semibold tracking-tight text-slate-950">
            Super Admin always has full access
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-600">
            The Super Admin role is locked and cannot be edited. Every active
            component stays enabled for it. Choose a custom role to configure
            its permissions.
          </p>
          <Link
            href={"/roles" as Route}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            <ArrowLeft className="size-4" />
            Back to roles
          </Link>
        </div>
      ) : (
        <>
          <RolePermissionStats menus={menus} selection={selection} />

          <div className="grid gap-5 xl:grid-cols-[1.35fr_0.65fr]">
            <section>
              <RoleForm
                mode="edit"
                defaultValues={{
                  roleName: role.roleName,
                  description: role.description ?? "",
                  defaultPageModuleId: getRoleDefaultPageId(role),
                }}
                defaultPageOptions={defaultPageOptions}
                systemRole={role.isSystem === true}
                submitting={submitting}
                error={submitError}
                onSubmit={handleSubmit}
                onCancel={handleCancel}
              >
                <PermissionMatrix
                  menus={menus}
                  selection={selection}
                  onToggleComponent={(componentId) =>
                    setSelection((current) => ({
                      ...current,
                      [componentId]: !current[componentId],
                    }))
                  }
                  onToggleComponents={(componentIds, enabled) =>
                    setSelection((current) =>
                      setComponentsEnabled(current, componentIds, enabled),
                    )
                  }
                />
              </RoleForm>
            </section>

            <aside className="space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="text-sm font-semibold text-slate-950">
                  Current role
                </h2>
                <dl className="mt-4 space-y-3 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-xs text-slate-400">Type</dt>
                    <dd className="text-xs font-semibold text-slate-700">
                      {role.isSystem ? "System role" : "Custom role"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-xs text-slate-400">Permissions</dt>
                    <dd className="text-xs font-semibold text-slate-700">
                      {permissionConfigured ? "Configured" : "Not configured"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-xs text-slate-400">Status</dt>
                    <dd>
                      <StatusBadge active={role.isActive} />
                    </dd>
                  </div>
                </dl>

                <button
                  type="button"
                  onClick={() => setStatusOpen(true)}
                  disabled={role.isSystem === true}
                  className={
                    role.isActive
                      ? "mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-sm font-semibold text-rose-600 shadow-sm transition hover:border-rose-300 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                      : "mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                  }
                  title={
                    role.isSystem
                      ? "System roles cannot be deactivated"
                      : undefined
                  }
                >
                  <Power className="size-4" />
                  {role.isActive ? "Deactivate role" : "Activate role"}
                </button>

                {role.isSystem ? (
                  <p className="mt-3 rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-500">
                    System roles cannot be deactivated. You can still update the
                    description, default page, and permissions.
                  </p>
                ) : null}
              </div>

              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-sm leading-6 text-slate-500 shadow-sm">
                A role can only be deactivated when no user is assigned to it.
                Existing permissions are kept when a role is deactivated.
              </div>
            </aside>
          </div>
        </>
      )}

      <ConfirmDialog
        open={statusOpen}
        title={role?.isActive ? "Deactivate role?" : "Activate role?"}
        description={
          role?.isActive
            ? `${role.roleName} will no longer be available for assignment until it is activated again. Users already assigned to it keep their access.`
            : `${role?.roleName ?? "This role"} will become available for assignment again.`
        }
        confirmLabel={role?.isActive ? "Deactivate" : "Activate"}
        tone={role?.isActive ? "danger" : "default"}
        loading={statusSaving}
        onConfirm={() => void handleStatusChange()}
        onClose={() => {
          if (!statusSaving) {
            setStatusOpen(false);
          }
        }}
      />
    </div>
  );
}
