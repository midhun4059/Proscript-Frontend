"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { LogOut, Menu } from "lucide-react";

import { logoutUser } from "@/features/auth/auth.actions";
import {
  selectAuthUser,
  selectUserRoleName,
} from "@/features/auth/auth.selectors";
import { APP_ROUTES } from "@/lib/routes/app-routes";
import { getInitials } from "@/lib/utils/format";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

type TopbarProps = {
  onOpenMenu: () => void;
  onShowSidebar: () => void;
  sidebarCollapsed: boolean;
};

export function Topbar({
  onOpenMenu,
  onShowSidebar,
  sidebarCollapsed,
}: TopbarProps) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const user = useAppSelector(selectAuthUser);
  const roleName = useAppSelector(selectUserRoleName);
  const [signingOut, setSigningOut] = useState(false);

  async function handleLogout() {
    setSigningOut(true);

    try {
      await logoutUser(dispatch);
      router.replace(APP_ROUTES.login as Route);
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/85 backdrop-blur-xl">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onOpenMenu}
          className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 shadow-sm transition hover:border-slate-300 hover:text-slate-900 lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="size-5" />
        </button>

        {sidebarCollapsed ? (
          <button
            type="button"
            onClick={onShowSidebar}
            aria-label="Show navigation menu"
            aria-expanded={false}
            aria-controls="app-sidebar"
            title="Show navigation menu"
            className="hidden rounded-xl border border-slate-200 bg-white p-2 text-slate-600 shadow-sm transition hover:border-slate-300 hover:text-slate-900 lg:inline-flex"
          >
            <Menu className="size-5" />
          </button>
        ) : null}

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-slate-500">
            Secure clinic operations
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href={APP_ROUTES.profile as Route}
            title="Open profile"
            aria-label={`Open profile for ${user?.fullName ?? "current user"}`}
            className="group flex items-center gap-3 rounded-2xl px-1.5 py-1 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/40"
          >
            <span className="block max-w-24 text-right sm:max-w-48">
              <span className="block truncate text-sm font-semibold text-slate-900">
                {user?.fullName ?? "ProScript user"}
              </span>
              <span className="block truncate text-xs text-slate-500">
                {roleName}
              </span>
            </span>

            <span
              aria-hidden="true"
              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white shadow-sm transition group-hover:bg-teal-700"
            >
              {getInitials(user?.fullName ?? "")}
            </span>
          </Link>

          <button
            type="button"
            onClick={() => void handleLogout()}
            disabled={signingOut}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 shadow-sm transition hover:border-slate-300 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <LogOut className="size-4" />
            <span className="hidden sm:inline">
              {signingOut ? "Signing out..." : "Sign out"}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
