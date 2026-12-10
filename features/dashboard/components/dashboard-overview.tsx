"use client";

import Link from "next/link";
import type { Route } from "next";
import {
  ArrowUpRight,
  KeyRound,
  LayoutGrid,
  Layers3,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { ModuleIcon } from "@/components/ui/module-icon";
import {
  selectAuthUser,
  selectPermissions,
  selectUserRoleName,
} from "@/features/auth/auth.selectors";
import { getFirstName } from "@/features/auth/auth.types";
import {
  getAccessibleMenus,
  getEnabledComponents,
} from "@/features/permissions/permissions.utils";
import { getModuleHref } from "@/lib/routes/module-routes";
import { useAppSelector } from "@/store/hooks";

export function DashboardOverview() {
  const user = useAppSelector(selectAuthUser);
  const roleName = useAppSelector(selectUserRoleName);
  const permissions = useAppSelector(selectPermissions);
  const accessibleMenus = permissions
    ? getAccessibleMenus(permissions.menus)
    : [];

  const enabledComponentCount = accessibleMenus.reduce(
    (total, menu) => total + getEnabledComponents(menu).length,
    0,
  );

  const firstName = user ? getFirstName(user.fullName) : "there";

  return (
    <div className="space-y-7">
      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="relative px-6 py-8 sm:px-8 lg:px-10 lg:py-10">
          <div className="absolute inset-y-0 right-0 hidden w-2/5 bg-[radial-gradient(circle_at_top_right,rgba(13,148,136,0.14),transparent_18rem)] lg:block" />
          <div className="relative max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
              <Sparkles className="size-3.5" />
              Your access is ready
            </div>
            <h1 className="mt-5 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
              Good to see you, {firstName}.
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">
              This workspace is shaped by the permissions assigned to your{" "}
              <span className="font-medium text-slate-700">{roleName}</span>{" "}
              role. Only the modules you can use are shown below.
            </p>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                Your role
              </p>
              <p className="mt-2 text-lg font-semibold text-slate-950">
                {roleName}
              </p>
            </div>
            <span className="rounded-xl bg-slate-100 p-3 text-slate-600">
              <ShieldCheck className="size-5" />
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                Available modules
              </p>
              <p className="mt-2 text-lg font-semibold text-slate-950">
                {accessibleMenus.length}
              </p>
            </div>
            <span className="rounded-xl bg-teal-50 p-3 text-teal-700">
              <Layers3 className="size-5" />
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:col-span-2 xl:col-span-1">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                Enabled actions
              </p>
              <p className="mt-2 text-lg font-semibold text-slate-950">
                {enabledComponentCount}
              </p>
            </div>
            <span className="rounded-xl bg-emerald-50 p-3 text-emerald-700">
              <KeyRound className="size-5" />
            </span>
          </div>
        </div>
      </section>

      <section>
        <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-slate-950">
              Your modules
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Every module here has at least one permission enabled for your
              role.
            </p>
          </div>
          <p className="text-xs font-medium text-slate-400">
            {permissions?.permissionConfigured
              ? "Permission configuration active"
              : "No permission configuration found"}
          </p>
        </div>

        {accessibleMenus.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {accessibleMenus.map((menu) => {
              const enabledComponents = getEnabledComponents(menu);

              return (
                <Link
                  key={menu._id}
                  href={getModuleHref(menu) as Route}
                  className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-lg hover:shadow-teal-900/5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="rounded-xl bg-slate-100 p-3 text-slate-700 transition group-hover:bg-teal-50 group-hover:text-teal-700">
                      <ModuleIcon
                        name={menu.moduleIcon}
                        className="size-5"
                      />
                    </span>
                    <ArrowUpRight className="size-4 text-slate-300 transition group-hover:text-teal-600" />
                  </div>
                  <div className="mt-4">
                    <h3 className="text-sm font-semibold text-slate-950">
                      {menu.moduleName}
                    </h3>
                    <p className="mt-1 font-mono text-[11px] text-slate-400">
                      {menu.moduleKey}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
                    <span className="text-xs text-slate-500">
                      {enabledComponents.length}{" "}
                      {enabledComponents.length === 1 ? "action" : "actions"}{" "}
                      enabled
                    </span>
                    <span className="text-xs font-semibold text-teal-700">
                      Open
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center shadow-sm">
            <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
              <ShieldAlert className="size-6" />
            </span>
            <h3 className="mt-5 text-base font-semibold text-slate-950">
              No modules are enabled for your role
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
              Your account is active, but no module has an enabled component
              yet. Ask your ProScript administrator to configure permissions
              for your role.
            </p>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-start gap-3">
          <span className="rounded-xl bg-slate-100 p-2.5 text-slate-600">
            <LayoutGrid className="size-5" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-slate-950">
              How access works
            </h2>
            <p className="mt-1 text-sm leading-6 text-slate-500">
              A module opens when at least one of its components is enabled for
              your role. Individual buttons, tables, and cards will use their
              own component permissions as those module screens are added.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
