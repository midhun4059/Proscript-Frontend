"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { AlertCircle, ArrowLeft, LoaderCircle, Power } from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { refreshPermissions } from "@/features/auth/auth.actions";
import { selectAuthUser } from "@/features/auth/auth.selectors";
import { useHasComponentPermission } from "@/features/permissions/permissions.hooks";
import { getApiErrorMessage } from "@/lib/api/errors";
import { getInitials } from "@/lib/utils/format";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

import {
  getRoleOptions,
  getUserById,
  updateUser,
  updateUserStatus,
} from "../users.api";
import type { ManagedUser, RoleOption } from "../users.types";
import type { UserFormValues } from "../users.validation";
import { getUserRoleId, getUserRoleName } from "../users.utils";
import { ChangePasswordCard } from "./change-password-card";
import { UserForm } from "./user-form";

type UserEditViewProps = {
  userId: string;
};

export function UserEditView({ userId }: UserEditViewProps) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const currentUser = useAppSelector(selectAuthUser);
  const canEdit = useHasComponentPermission("user_management", "user_edit");
  const canActivate = useHasComponentPermission(
    "user_management",
    "user_activate",
  );

  const [user, setUser] = useState<ManagedUser | null>(null);
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [statusOpen, setStatusOpen] = useState(false);
  const [statusSaving, setStatusSaving] = useState(false);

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

  async function handleStatusChange() {
    if (!user) {
      return;
    }

    setStatusSaving(true);

    try {
      const updated = await updateUserStatus(user._id, !user.isActive);
      setUser(updated);
      setStatusOpen(false);
      void refreshPermissions(dispatch);
    } catch {
      // The API client surfaces the backend message as a toast.
    } finally {
      setStatusSaving(false);
    }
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

  const isSelf = user ? user._id === currentUser?._id : false;
  const selfDeactivation = isSelf && user?.isActive === true;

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

              {canActivate ? (
                <button
                  type="button"
                  onClick={() => setStatusOpen(true)}
                  disabled={selfDeactivation}
                  className={
                    user.isActive
                      ? "mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-sm font-semibold text-rose-600 shadow-sm transition hover:border-rose-300 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                      : "mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                  }
                  title={
                    selfDeactivation
                      ? "You cannot deactivate your own account"
                      : undefined
                  }
                >
                  <Power className="size-4" />
                  {user.isActive ? "Deactivate account" : "Activate account"}
                </button>
              ) : null}

              {selfDeactivation ? (
                <p className="mt-3 rounded-lg border border-dashed border-teal-200 bg-teal-50/60 px-3 py-2 text-xs leading-5 text-teal-800">
                  This is your own account, so it cannot be deactivated here.
                </p>
              ) : null}
            </div>

            <ChangePasswordCard userId={user._id} />

            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-sm leading-6 text-slate-500 shadow-sm">
              Saving returns you to the user list. Use the power button above or
              the action on the user list to activate or deactivate the account.
            </div>
          </aside>
        </div>
      )}

      <ConfirmDialog
        open={statusOpen}
        title={user?.isActive ? "Deactivate account?" : "Activate account?"}
        description={
          user?.isActive
            ? `${user.fullName} will no longer be able to sign in until the account is activated again.`
            : `${user?.fullName ?? "This account"} will be able to sign in again with their existing password.`
        }
        confirmLabel={user?.isActive ? "Deactivate" : "Activate"}
        tone={user?.isActive ? "danger" : "default"}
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
