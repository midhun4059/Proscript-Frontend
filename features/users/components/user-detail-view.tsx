"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  Clock,
  LoaderCircle,
  Mail,
  Pencil,
  Power,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { selectAuthUser } from "@/features/auth/auth.selectors";
import { useHasComponentPermission } from "@/features/permissions/permissions.hooks";
import { getApiErrorMessage } from "@/lib/api/errors";
import { formatDate, formatDateTime, getInitials } from "@/lib/utils/format";
import { useAppSelector } from "@/store/hooks";

import { getUserById, updateUserStatus } from "../users.api";
import type { ManagedUser } from "../users.types";
import { getUserRoleName } from "../users.utils";

type UserDetailViewProps = {
  userId: string;
};

export function UserDetailView({ userId }: UserDetailViewProps) {
  const currentUser = useAppSelector(selectAuthUser);

  const canViewDetail = useHasComponentPermission(
    "user_management",
    "user_view_by_id",
  );
  const canEdit = useHasComponentPermission("user_management", "user_edit");
  const canActivate = useHasComponentPermission(
    "user_management",
    "user_activate",
  );

  const [user, setUser] = useState<ManagedUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [statusOpen, setStatusOpen] = useState(false);
  const [statusSaving, setStatusSaving] = useState(false);

  const loadUser = useCallback(() => {
    void Promise.allSettled([getUserById(userId)]).then(([result]) => {
      if (result.status === "fulfilled") {
        setUser(result.value);
        setError(null);
      } else {
        setUser(null);
        setError(getApiErrorMessage(result.reason));
      }

      setLoading(false);
    });
  }, [userId]);

  useEffect(() => {
    let cancelled = false;

    void getUserById(userId).then(
      (value) => {
        if (cancelled) {
          return;
        }

        setUser(value);
        setError(null);
        setLoading(false);
      },
      (reason: unknown) => {
        if (cancelled) {
          return;
        }

        setUser(null);
        setError(getApiErrorMessage(reason));
        setLoading(false);
      },
    );

    return () => {
      cancelled = true;
    };
  }, [userId]);

  function handleRetry() {
    setLoading(true);
    setError(null);
    loadUser();
  }

  async function handleStatusChange() {
    if (!user) {
      return;
    }

    setStatusSaving(true);
    setError(null);

    try {
      const updated = await updateUserStatus(user._id, !user.isActive);
      setUser(updated);
      setStatusOpen(false);
    } catch {
      // The API client surfaces the backend message as a toast.
    } finally {
      setStatusSaving(false);
    }
  }

  if (!canViewDetail) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Access control"
          title="User details"
          description="Review the account, its role, and its status."
        />
        <AccessDeniedCard
          title="User details are not enabled for your role"
          description="Your role does not include the user-detail component permission."
          backHref="/users"
          backLabel="Back to users"
        />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-16 text-sm text-slate-500 shadow-sm">
        <LoaderCircle className="size-5 animate-spin text-teal-600" />
        Loading user...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="space-y-5">
        <Link
          href={"/users" as Route}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900"
        >
          <ArrowLeft className="size-4" />
          Back to users
        </Link>
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-4 text-sm leading-6 text-rose-700"
        >
          <AlertCircle className="mt-0.5 size-4.5 shrink-0" />
          <div className="flex-1">
            {error ?? "This user could not be loaded."}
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

  const isSelf = user._id === currentUser?._id;
  const selfDeactivation = isSelf && user.isActive;

  return (
    <div className="space-y-6">
      <Link
        href={"/users" as Route}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900"
      >
        <ArrowLeft className="size-4" />
        Back to users
      </Link>

      <PageHeader
        eyebrow="Access control"
        title={user.fullName}
        description="Review the account, its role, and its status."
        actions={
          <>
            {canEdit ? (
              <Link
                href={`/users/${user._id}/edit` as Route}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
              >
                <Pencil className="size-4" />
                Edit user
              </Link>
            ) : null}
            {canActivate ? (
              <button
                type="button"
                onClick={() => setStatusOpen(true)}
                disabled={selfDeactivation}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition hover:border-slate-300 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
                title={
                  selfDeactivation
                    ? "You cannot deactivate your own account"
                    : undefined
                }
              >
                <Power className="size-4" />
                {user.isActive ? "Deactivate" : "Activate"}
              </button>
            ) : null}
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-semibold text-white">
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
        <StatusBadge active={user.isActive} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-950">
            Account details
          </h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-start gap-3">
              <UserRound className="mt-0.5 size-4 shrink-0 text-slate-400" />
              <div className="min-w-0">
                <dt className="text-xs text-slate-400">Full name</dt>
                <dd className="truncate font-medium text-slate-800">
                  {user.fullName}
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 size-4 shrink-0 text-slate-400" />
              <div className="min-w-0">
                <dt className="text-xs text-slate-400">Email</dt>
                <dd className="truncate font-medium text-slate-800">
                  {user.email}
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-slate-400" />
              <div className="min-w-0">
                <dt className="text-xs text-slate-400">Role</dt>
                <dd className="truncate font-medium text-slate-800">
                  {getUserRoleName(user)}
                </dd>
              </div>
            </div>
          </dl>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-950">
            Account activity
          </h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-slate-400" />
              <div className="min-w-0">
                <dt className="text-xs text-slate-400">Status</dt>
                <dd className="mt-1">
                  <StatusBadge active={user.isActive} />
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <CalendarDays className="mt-0.5 size-4 shrink-0 text-slate-400" />
              <div className="min-w-0">
                <dt className="text-xs text-slate-400">Member since</dt>
                <dd className="truncate font-medium text-slate-800">
                  {formatDate(user.createdAt)}
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="mt-0.5 size-4 shrink-0 text-slate-400" />
              <div className="min-w-0">
                <dt className="text-xs text-slate-400">Last login</dt>
                <dd className="truncate font-medium text-slate-800">
                  {user.lastLogin
                    ? formatDateTime(user.lastLogin)
                    : "Never signed in"}
                </dd>
              </div>
            </div>
          </dl>
          <p className="mt-4 truncate rounded-lg bg-slate-50 px-3 py-2 font-mono text-[11px] text-slate-400">
            {user._id}
          </p>
        </section>
      </div>

      {isSelf ? (
        <div className="rounded-2xl border border-dashed border-teal-200 bg-teal-50/60 p-4 text-sm leading-6 text-teal-800">
          This is your own account. ProScript prevents you from deactivating
          yourself.
        </div>
      ) : null}

      <ConfirmDialog
        open={statusOpen}
        title={user.isActive ? "Deactivate account?" : "Activate account?"}
        description={
          user.isActive
            ? `${user.fullName} will no longer be able to sign in until the account is activated again.`
            : `${user.fullName} will be able to sign in again with their existing password.`
        }
        confirmLabel={user.isActive ? "Deactivate" : "Activate"}
        tone={user.isActive ? "danger" : "default"}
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
