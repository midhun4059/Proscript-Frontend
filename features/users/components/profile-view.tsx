"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  Clock,
  LoaderCircle,
  Mail,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { setUser } from "@/features/auth/auth.slice";
import { selectAuthUser } from "@/features/auth/auth.selectors";
import { getApiErrorMessage } from "@/lib/api/errors";
import { APP_ROUTES } from "@/lib/routes/app-routes";
import { formatDate, formatDateTime, getInitials } from "@/lib/utils/format";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

import { getCurrentUser } from "../users.api";
import type { ManagedUser } from "../users.types";
import { getUserRoleName } from "../users.utils";
import { ChangePasswordCard } from "./change-password-card";

export function ProfileView() {
  const dispatch = useAppDispatch();
  const authUser = useAppSelector(selectAuthUser);

  const [profile, setProfile] = useState<ManagedUser | null>(authUser);
  const [loading, setLoading] = useState(!authUser);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    void getCurrentUser().then(
      (user) => {
        if (cancelled) {
          return;
        }

        setProfile(user);
        setLoadError(null);
        setLoading(false);
        dispatch(setUser(user));
      },
      (error: unknown) => {
        if (cancelled) {
          return;
        }

        setLoadError(getApiErrorMessage(error));
        setLoading(false);
      },
    );

    return () => {
      cancelled = true;
    };
  }, [dispatch]);

  async function handleRefresh() {
    setLoading(true);
    setLoadError(null);

    try {
      const user = await getCurrentUser();
      setProfile(user);
      dispatch(setUser(user));
    } catch (error) {
      setLoadError(getApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  if (loading && !profile) {
    return (
      <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-16 text-sm text-slate-500 shadow-sm">
        <LoaderCircle className="size-5 animate-spin text-teal-600" />
        Loading profile...
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="space-y-5">
        <Link
          href={APP_ROUTES.dashboard as Route}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900"
        >
          <ArrowLeft className="size-4" />
          Back to dashboard
        </Link>
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-4 text-sm leading-6 text-rose-700"
        >
          <AlertCircle className="mt-0.5 size-4.5 shrink-0" />
          <div className="flex-1">
            {loadError ?? "Your profile could not be loaded."}
          </div>
        </div>
        <button
          type="button"
          onClick={() => void handleRefresh()}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        href={APP_ROUTES.dashboard as Route}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900"
      >
        <ArrowLeft className="size-4" />
        Back to dashboard
      </Link>

      <PageHeader
        eyebrow="My account"
        title="Profile"
        description="Review your account details and keep your password secure."
      />

      <section className="flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-slate-900 text-lg font-semibold text-white shadow-sm">
          {getInitials(profile.fullName)}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-semibold tracking-tight text-slate-950">
            {profile.fullName}
          </h2>
          <p className="truncate text-sm text-slate-500">
            {getUserRoleName(profile)}
          </p>
          <p className="truncate text-xs text-slate-400">{profile.email}</p>
        </div>
        <StatusBadge active={profile.isActive} />
      </section>

      {loadError ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-800"
        >
          <span>
            Showing the last available account details. {loadError}
          </span>
          <button
            type="button"
            onClick={() => void handleRefresh()}
            className="shrink-0 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
          >
            Refresh
          </button>
        </div>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-950">
              Account details
            </h2>
            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
              <div className="flex items-start gap-3">
                <UserRound className="mt-0.5 size-4 shrink-0 text-slate-400" />
                <div className="min-w-0">
                  <dt className="text-xs text-slate-400">Full name</dt>
                  <dd className="truncate font-medium text-slate-800">
                    {profile.fullName}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 size-4 shrink-0 text-slate-400" />
                <div className="min-w-0">
                  <dt className="text-xs text-slate-400">Email</dt>
                  <dd className="truncate font-medium text-slate-800">
                    {profile.email}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-slate-400" />
                <div className="min-w-0">
                  <dt className="text-xs text-slate-400">Role</dt>
                  <dd className="truncate font-medium text-slate-800">
                    {getUserRoleName(profile)}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-slate-400" />
                <div className="min-w-0">
                  <dt className="text-xs text-slate-400">Account status</dt>
                  <dd className="mt-1">
                    <StatusBadge active={profile.isActive} />
                  </dd>
                </div>
              </div>
            </dl>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-950">
              Account activity
            </h2>
            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
              <div className="flex items-start gap-3">
                <CalendarDays className="mt-0.5 size-4 shrink-0 text-slate-400" />
                <div className="min-w-0">
                  <dt className="text-xs text-slate-400">Member since</dt>
                  <dd className="truncate font-medium text-slate-800">
                    {formatDate(profile.createdAt)}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 size-4 shrink-0 text-slate-400" />
                <div className="min-w-0">
                  <dt className="text-xs text-slate-400">Last login</dt>
                  <dd className="truncate font-medium text-slate-800">
                    {profile.lastLogin
                      ? formatDateTime(profile.lastLogin)
                      : "Never signed in"}
                  </dd>
                </div>
              </div>
            </dl>
            <p className="mt-4 truncate rounded-lg bg-slate-50 px-3 py-2 font-mono text-[11px] text-slate-400">
              {profile._id}
            </p>
          </section>
        </div>

        <aside className="space-y-4">
          <ChangePasswordCard userId={profile._id} />

          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-sm leading-6 text-slate-500 shadow-sm">
            Use at least 8 characters for your new password. Avoid reusing a
            password from another account.
          </div>
        </aside>
      </div>
    </div>
  );
}
