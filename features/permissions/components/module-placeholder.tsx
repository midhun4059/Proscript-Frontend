"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import {
  ArrowLeft,
  CheckCircle2,
  Layers3,
  ShieldCheck,
  Wrench,
} from "lucide-react";

import { FullPageLoader } from "@/components/ui/full-page-loader";
import { ModuleIcon } from "@/components/ui/module-icon";
import { selectAuthStatus } from "@/features/auth/auth.selectors";
import { APP_ROUTES } from "@/lib/routes/app-routes";
import { useAppSelector } from "@/store/hooks";

import { selectPermissions } from "../permissions.selectors";
import {
  formatComponentKey,
  getEnabledComponents,
  getModuleByKey,
  getParentMenu,
  hasModuleAccess,
} from "../permissions.utils";

type ModulePlaceholderProps = {
  moduleKey: string;
};

export function ModulePlaceholder({ moduleKey }: ModulePlaceholderProps) {
  const router = useRouter();
  const authStatus = useAppSelector(selectAuthStatus);
  const permissions = useAppSelector(selectPermissions);

  const menu = permissions
    ? getModuleByKey(permissions.menus, moduleKey)
    : null;
  const accessible = menu ? hasModuleAccess(menu) : false;
  const parentMenu = permissions ? getParentMenu(permissions.menus, menu) : null;

  useEffect(() => {
    if (authStatus === "authenticated" && permissions && !accessible) {
      router.replace(APP_ROUTES.unauthorized as Route);
    }
  }, [accessible, authStatus, permissions, router]);

  if (authStatus !== "authenticated" || !menu || !accessible) {
    return <FullPageLoader message="Checking module access..." />;
  }

  const enabledComponents = getEnabledComponents(menu);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 font-medium text-slate-500 transition hover:text-slate-900"
        >
          <ArrowLeft className="size-3.5" />
          Dashboard
        </Link>
        {parentMenu ? (
          <>
            <span className="text-slate-300">/</span>
            <span>{parentMenu.moduleName}</span>
          </>
        ) : null}
        <span className="text-slate-300">/</span>
        <span className="font-medium text-slate-700">{menu.moduleName}</span>
      </div>

      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="relative px-6 py-8 sm:px-8 lg:px-10">
          <div className="absolute inset-y-0 right-0 hidden w-1/3 bg-[radial-gradient(circle_at_top_right,rgba(13,148,136,0.12),transparent_16rem)] lg:block" />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-4">
              <span className="rounded-2xl bg-teal-50 p-4 text-teal-700">
                <ModuleIcon
                  name={menu.moduleIcon}
                  className="size-7"
                  strokeWidth={1.8}
                />
              </span>
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                  <ShieldCheck className="size-3" />
                  Access granted
                </div>
                <h1 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
                  {menu.moduleName}
                </h1>
                <p className="mt-1 font-mono text-xs text-slate-400">
                  {menu.moduleKey}
                </p>
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-400">
                Enabled components
              </p>
              <p className="mt-1 text-2xl font-semibold text-slate-950">
                {enabledComponents.length}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-2">
            <Layers3 className="size-5 text-slate-500" />
            <h2 className="text-sm font-semibold text-slate-950">
              Components available to your role
            </h2>
          </div>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            These component keys come directly from the permissions configured
            for your role.
          </p>

          <ul className="mt-5 space-y-2">
            {enabledComponents.map((component) => (
              <li
                key={component.componentKey}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-800">
                      {formatComponentKey(component.componentKey)}
                    </p>
                    <p className="truncate font-mono text-[11px] text-slate-400">
                      {component.componentKey}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
                  Enabled
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-5 shadow-sm sm:p-6">
          <span className="inline-flex rounded-xl bg-amber-50 p-3 text-amber-600">
            <Wrench className="size-5" />
          </span>
          <h2 className="mt-4 text-sm font-semibold text-slate-950">
            Module shell is ready
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            Authentication, route protection, and the permission guard are
            wired up. The feature screens for this module are intentionally not
            part of this phase.
          </p>
          <p className="mt-4 rounded-xl bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-500">
            When this module is built, its real route will replace this shell
            in the module route registry.
          </p>
        </div>
      </section>
    </div>
  );
}
