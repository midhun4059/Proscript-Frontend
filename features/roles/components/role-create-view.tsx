"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { AlertCircle, ArrowLeft, LoaderCircle } from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { PageHeader } from "@/components/ui/page-header";
import { useHasComponentPermission } from "@/features/permissions/permissions.hooks";
import { getApiErrorMessage } from "@/lib/api/errors";

import {
  createRole,
  createRolePermissions,
  getPermissionCatalog,
} from "../roles.api";
import type {
  PermissionMatrixMenu,
  PermissionSelection,
} from "../roles.types";
import {
  buildPermissionsPayload,
  buildRolePayload,
  emptyPermissionSelection,
  getDefaultPageOptions,
  setComponentsEnabled,
} from "../roles.utils";
import type { RoleFormValues } from "../roles.validation";
import { PermissionMatrix } from "./permission-matrix";
import { RolePermissionStats } from "./permission-stats";
import { RoleForm } from "./role-form";

export function RoleCreateView() {
  const router = useRouter();
  const canCreate = useHasComponentPermission("role_management", "add_role");

  const [menus, setMenus] = useState<PermissionMatrixMenu[]>([]);
  const [selection, setSelection] = useState<PermissionSelection>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const applyCatalog = useCallback(
    (result: PromiseSettledResult<PermissionMatrixMenu[]>) => {
      if (result.status === "fulfilled") {
        setMenus(result.value);
        setSelection(emptyPermissionSelection(result.value));
        setLoadError(null);
      } else {
        setMenus([]);
        setSelection({});
        setLoadError(getApiErrorMessage(result.reason));
      }

      setLoading(false);
    },
    [],
  );

  useEffect(() => {
    if (!canCreate) {
      return;
    }

    let cancelled = false;

    void getPermissionCatalog(false).then((catalog) => {
      if (!cancelled) {
        applyCatalog({ status: "fulfilled", value: catalog });
      }
    }).catch((error: unknown) => {
      if (!cancelled) {
        applyCatalog({ status: "rejected", reason: error });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [applyCatalog, canCreate]);

  function handleRetry() {
    setLoading(true);
    setLoadError(null);

    void getPermissionCatalog(false)
      .then((catalog) => applyCatalog({ status: "fulfilled", value: catalog }))
      .catch((error: unknown) =>
        applyCatalog({ status: "rejected", reason: error }),
      );
  }

  async function handleSubmit(values: RoleFormValues) {
    setSubmitting(true);
    setSubmitError(null);

    let createdRoleId: string | null = null;

    try {
      const role = await createRole(buildRolePayload(values));
      createdRoleId = role._id;

      await createRolePermissions(role._id, {
        permissions: buildPermissionsPayload(menus, selection),
      });

      router.push("/roles" as Route);
    } catch (error) {
      if (createdRoleId) {
        // The role exists but its permissions could not be saved. Send the
        // user to the edit screen so they can retry without creating a
        // duplicate role.
        router.push(`/roles/${createdRoleId}/edit` as Route);
        return;
      }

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

    router.push("/roles" as Route);
  }

  if (!canCreate) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Administration"
          title="Add role"
          description="Create a role, choose its default page, and enable the components it can use."
        />
        <AccessDeniedCard
          title="Creating roles is not enabled for your role"
          description="Your role does not include the add-role component permission."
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
        title="Add role"
        description="Create the role, pick its default landing page, then enable the menus and components it should use. Both are saved together."
      />

      {loading ? (
        <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-16 text-sm text-slate-500 shadow-sm">
          <LoaderCircle className="size-5 animate-spin text-teal-600" />
          Loading menus and components...
        </div>
      ) : loadError ? (
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-700"
          >
            <AlertCircle className="mt-0.5 size-4.5 shrink-0" />
            <div className="flex-1">{loadError}</div>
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
          <RolePermissionStats menus={menus} selection={selection} />

          <RoleForm
            mode="create"
            defaultValues={{}}
            defaultPageOptions={getDefaultPageOptions(menus)}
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
        </>
      )}
    </div>
  );
}
