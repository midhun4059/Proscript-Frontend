"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import {
  AlertCircle,
  ArrowLeft,
  LoaderCircle,
  Pencil,
  ShieldCheck,
} from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { useHasComponentPermission } from "@/features/permissions/permissions.hooks";
import { getApiErrorMessage } from "@/lib/api/errors";

import { getRolePermissions } from "../roles.api";
import type {
  ManagedRole,
  PermissionMatrixMenu,
  PermissionSelection,
  RolePermissionsResponse,
} from "../roles.types";
import {
  selectionFromMenus,
  toManagedRole,
} from "../roles.utils";
import { PermissionMatrix } from "./permission-matrix";
import { RolePermissionStats } from "./permission-stats";

type RoleDetailViewProps = {
  roleId: string;
};

function getDefaultPageLabel(
  role: ManagedRole,
  menus: PermissionMatrixMenu[],
): string {
  if (!role.defaultPageModuleId) {
    return "No default page";
  }

  const defaultPageId =
    typeof role.defaultPageModuleId === "string"
      ? role.defaultPageModuleId
      : role.defaultPageModuleId._id;

  return (
    menus.find((menu) => menu._id === defaultPageId)?.moduleName ??
    "Menu unavailable"
  );
}

export function RoleDetailView({ roleId }: RoleDetailViewProps) {
  const canViewCards = useHasComponentPermission(
    "role_management",
    "role_cards",
  );
  const canViewTable = useHasComponentPermission(
    "role_management",
    "role_table",
  );
  const canView = canViewCards || canViewTable;
  const canEdit = useHasComponentPermission(
    "role_management",
    "role_actions",
  );

  const [role, setRole] = useState<ManagedRole | null>(null);
  const [menus, setMenus] = useState<PermissionMatrixMenu[]>([]);
  const [selection, setSelection] = useState<PermissionSelection>({});
  const [permissionConfigured, setPermissionConfigured] = useState(false);
  const [locked, setLocked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const applyResult = useCallback(
    (result: PromiseSettledResult<RolePermissionsResponse>) => {
      if (result.status === "fulfilled") {
        setRole(toManagedRole(result.value));
        setMenus(result.value.menus);
        setSelection(selectionFromMenus(result.value.menus));
        setPermissionConfigured(result.value.permissionConfigured);
        setLocked(result.value.isLocked);
        setLoadError(null);
      } else {
        setRole(null);
        setMenus([]);
        setSelection({});
        setLoadError(getApiErrorMessage(result.reason));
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

    void getRolePermissions(roleId)
      .then((result) => {
        if (!cancelled) {
          applyResult({ status: "fulfilled", value: result });
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          applyResult({ status: "rejected", reason: error });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [applyResult, canView, roleId]);

  function handleRetry() {
    setLoading(true);
    setLoadError(null);

    void getRolePermissions(roleId)
      .then((result) => applyResult({ status: "fulfilled", value: result }))
      .catch((error: unknown) =>
        applyResult({ status: "rejected", reason: error }),
      );
  }

  if (!canView) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Administration"
          title="Role permissions"
          description="See which menus and components this role can use."
        />
        <AccessDeniedCard
          title="Viewing roles is not enabled for your role"
          description="Your role does not include the component permission required to view role permissions."
          backHref="/dashboard"
          backLabel="Back to dashboard"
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
        title={role ? role.roleName : "Role permissions"}
        description="Read-only view of this role and the components it can use."
        actions={
          canEdit && role ? (
            <Link
              href={`/roles/${role._id}/edit` as Route}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
            >
              <Pencil className="size-4" />
              Edit role & permissions
            </Link>
          ) : null
        }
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
      ) : (
        <>
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-slate-950">
                  Role details
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                  {role.description?.trim() || "No description provided."}
                </p>
              </div>

              {locked ? (
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-100">
                  <ShieldCheck className="size-3.5" />
                  Full access
                </span>
              ) : null}
            </div>

            <dl className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <dt className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                  Default page
                </dt>
                <dd className="mt-2 text-sm font-semibold text-slate-800">
                  {getDefaultPageLabel(role, menus)}
                </dd>
              </div>

              <div>
                <dt className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                  Role type
                </dt>
                <dd className="mt-2 text-sm font-semibold text-slate-800">
                  {role.isSystem ? "System role" : "Custom role"}
                </dd>
              </div>

              <div>
                <dt className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                  Permissions
                </dt>
                <dd className="mt-2 text-sm font-semibold text-slate-800">
                  {permissionConfigured ? "Configured" : "Not configured"}
                </dd>
              </div>

              <div>
                <dt className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                  Status
                </dt>
                <dd className="mt-2">
                  <StatusBadge active={role.isActive} />
                </dd>
              </div>
            </dl>

            {locked ? (
              <p className="mt-5 rounded-lg border border-dashed border-emerald-200 bg-emerald-50/60 px-3 py-2 text-xs leading-5 text-emerald-700">
                Super Admin always has every active component enabled, so its
                permissions cannot be changed.
              </p>
            ) : !permissionConfigured ? (
              <p className="mt-5 rounded-lg border border-dashed border-amber-200 bg-amber-50/60 px-3 py-2 text-xs leading-5 text-amber-700">
                No permissions have been saved for this role yet, so every
                component is off. Open the edit page to configure them.
              </p>
            ) : null}
          </section>

          {canViewCards ? (
            <RolePermissionStats menus={menus} selection={selection} />
          ) : null}

          <PermissionMatrix
            readOnly
            menus={menus}
            selection={selection}
          />
        </>
      )}
    </div>
  );
}
