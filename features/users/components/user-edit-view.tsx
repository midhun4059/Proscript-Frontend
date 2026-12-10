"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { AlertCircle, ArrowLeft, LoaderCircle } from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { useHasComponentPermission } from "@/features/permissions/permissions.hooks";
import { getApiErrorMessage } from "@/lib/api/errors";
import { getInitials } from "@/lib/utils/format";

import {
  getRoleOptions,
  getUserById,
  updateUser,
} from "../users.api";
import type { ManagedUser, RoleOption } from "../users.types";
import type { UserFormValues } from "../users.validation";
import { getUserRoleId, getUserRoleName } from "../users.utils";
import { UserForm } from "./user-form";

type UserEditViewProps = {
  userId: string;
};

export function UserEditView({ userId }: UserEditViewProps) {
  const router = useRouter();
  const canEdit = useHasComponentPermission("user_management", "user_edit");

  const [user, setUser] = useState<ManagedUser | null>(null);
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const loadData = useCallback(() => {
    setLoading(true);
    setLoadError(null);

    void Promise.allSettled([getUserById(userId), getRoleOptions()]).then(
      ([userResult, rolesResult]) => {
        if (userResult.status === "fulfilled") {
          setUser(userResult.value);
        } else {
          setUser(null);
          setLoadError(getApiErrorMessage(userResult.reason));
        }

        if (rolesResult.status === "fulfilled") {
          setRoles(rolesResult.value);
        } else {
          setRoles([]);
        }

        setLoading(false);
      },
    );
  }, [userId]);

  useEffect(() => {
    if (!canEdit) {
      return;
    }

    let cancelled = false;

    void Promise.allSettled([getUserById(userId), getRoleOptions()]).then(
      ([userResult, rolesResult]) => {
        if (cancelled) {
          return;
        }

        if (userResult.status === "fulfilled") {
          setUser(userResult.value);
        } else {
          setUser(null);
          setLoadError(getApiErrorMessage(userResult.reason));
        }

        if (rolesResult.status === "fulfilled") {
          setRoles(rolesResult.value);
        } else {
          setRoles([]);
        }

        setLoading(false);
      },
    );

    return () => {
      cancelled = true;
    };
  }, [canEdit, userId]);

  async function handleSubmit(values: UserFormValues) {
    if (!user) {
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      await updateUser(user._id, {
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        roleId: values.roleId,
      });

      router.push("/users" as Route);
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

    router.push(`/users/${userId}` as Route);
  }

  if (!canEdit) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Access control"
          title="Edit user"
          description="Update the account details and assigned role."
        />
        <AccessDeniedCard
          title="Editing users is not enabled for your role"
          description="Your role does not include the user-edit component permission."
          backHref={`/users/${userId}`}
          backLabel="Back to user"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        href={`/users/${userId}` as Route}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900"
      >
        <ArrowLeft className="size-4" />
        Back to user
      </Link>

      <PageHeader
        eyebrow="Access control"
        title={user ? `Edit ${user.fullName}` : "Edit user"}
        description="Update the account details and assigned role."
      />

      {loading ? (
        <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-16 text-sm text-slate-500 shadow-sm">
          <LoaderCircle className="size-5 animate-spin text-teal-600" />
          Loading user...
        </div>
      ) : !user ? (
        <div className="space-y-4">
          <div
            role="alert"
            className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-700"
          >
            <AlertCircle className="mt-0.5 size-4.5 shrink-0" />
            <div className="flex-1">
              {loadError ?? "This user could not be loaded."}
            </div>
          </div>
          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
          >
            Try again
          </button>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <UserForm
              mode="edit"
              roles={roles}
              defaultValues={{
                fullName: user.fullName,
                email: user.email,
                roleId: getUserRoleId(user),
              }}
              submitting={submitting}
              error={submitError}
              onSubmit={handleSubmit}
              onCancel={handleCancel}
            />
          </section>

          <aside className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-sm font-semibold text-slate-950">
                Current account
              </h2>
              <div className="mt-4 flex items-center gap-3">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">
                  {getInitials(user.fullName)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {user.email}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {getUserRoleName(user)}
                  </p>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5">
                <span className="text-xs font-medium text-slate-500">
                  Status
                </span>
                <StatusBadge active={user.isActive} />
              </div>
            </div>

            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-sm leading-6 text-slate-500 shadow-sm">
              Saving returns you to the user list. Use the power action on the
              list or detail page to activate or deactivate the account.
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
