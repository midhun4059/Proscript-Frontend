"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import {
  ArrowLeft,
  KeyRound,
  LogOut,
  ShieldX,
} from "lucide-react";

import { BrandMark } from "@/components/ui/brand-mark";
import { FullPageLoader } from "@/components/ui/full-page-loader";
import { logoutUser } from "@/features/auth/auth.actions";
import {
  selectAuthStatus,
  selectAuthUser,
  selectUserRoleName,
} from "@/features/auth/auth.selectors";
import { selectAccessibleMenus } from "@/features/permissions/permissions.selectors";
import { APP_ROUTES } from "@/lib/routes/app-routes";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

export function UnauthorizedView() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const status = useAppSelector(selectAuthStatus);
  const user = useAppSelector(selectAuthUser);
  const roleName = useAppSelector(selectUserRoleName);
  const accessibleMenus = useAppSelector(selectAccessibleMenus);

  if (status === "idle" || status === "booting") {
    return <FullPageLoader message="Checking your access..." />;
  }

  const authenticated = status === "authenticated" && Boolean(user);

  async function handleLogout() {
    await logoutUser(dispatch);
    router.replace(APP_ROUTES.login as Route);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-10">
      <div className="w-full max-w-2xl">
        <div className="mb-8 flex items-center justify-center gap-3">
          <BrandMark />
          <div>
            <p className="text-lg font-semibold tracking-tight text-slate-950">
              ProScript
            </p>
            <p className="text-sm text-slate-500">Clinic operations</p>
          </div>
        </div>

        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-900/5">
          <div className="border-b border-slate-100 bg-gradient-to-br from-amber-50 via-white to-rose-50 px-6 py-10 text-center sm:px-10">
            <span className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-white text-amber-600 shadow-sm ring-1 ring-amber-100">
              <ShieldX className="size-8" strokeWidth={1.8} />
            </span>
            <p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-amber-700">
              Access blocked
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
              You do not have permission for this page
            </h1>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-slate-500">
              ProScript only opens modules that are enabled for your role. If
              you believe this is a mistake, ask your administrator to review
              your role permissions.
            </p>
          </div>

          <div className="px-6 py-7 sm:px-10">
            {authenticated ? (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-400">
                      Signed in as
                    </p>
                    <p className="mt-1 truncate text-sm font-semibold text-slate-900">
                      {user?.fullName}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {user?.email}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-400">
                      Current role
                    </p>
                    <p className="mt-1 truncate text-sm font-semibold text-slate-900">
                      {roleName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {accessibleMenus.length}{" "}
                      {accessibleMenus.length === 1 ? "module" : "modules"}{" "}
                      available
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex flex-col gap-2 sm:flex-row">
                  <Link
                    href="/dashboard"
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                  >
                    <ArrowLeft className="size-4" />
                    Back to dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={() => void handleLogout()}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
                  >
                    <LogOut className="size-4" />
                    Sign out
                  </button>
                </div>
              </>
            ) : (
              <div className="text-center">
                <p className="text-sm leading-6 text-slate-500">
                  Sign in with an account that has access to this module.
                </p>
                <Link
                  href="/login"
                  className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                  <KeyRound className="size-4" />
                  Go to sign in
                </Link>
              </div>
            )}

            <p className="mt-6 text-center text-xs leading-5 text-slate-400">
              Role and component permissions are enforced by the ProScript
              backend. This page only reflects that decision in the interface.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
