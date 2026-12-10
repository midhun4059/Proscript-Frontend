"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Route } from "next";
import {
  ChevronRight,
  LayoutDashboard,
  ShieldCheck,
  X,
} from "lucide-react";

import { BrandMark } from "@/components/ui/brand-mark";
import { ModuleIcon } from "@/components/ui/module-icon";
import { selectUserRoleName } from "@/features/auth/auth.selectors";
import { selectMenuTree } from "@/features/permissions/permissions.selectors";
import type { ModuleTreeNode } from "@/features/permissions/permissions.types";
import { hasModuleAccess } from "@/features/permissions/permissions.utils";
import { getModuleHref } from "@/lib/routes/module-routes";
import { cn } from "@/lib/utils/cn";
import { useAppSelector } from "@/store/hooks";

type SidebarProps = {
  onNavigate?: () => void;
  onClose?: () => void;
};

function isCurrentPath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

type ModuleNavItemProps = {
  menu: ModuleTreeNode;
  pathname: string;
  onNavigate?: () => void;
  nested?: boolean;
};

function ModuleNavItem({
  menu,
  pathname,
  onNavigate,
  nested = false,
}: ModuleNavItemProps) {
  const href = getModuleHref(menu);
  const active = isCurrentPath(pathname, href);

  if (menu.children.length > 0) {
    return (
      <div className="space-y-1">
        {hasModuleAccess(menu) ? (
          <Link
            href={href as Route}
            onClick={onNavigate}
            className={cn(
              "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
              active
                ? "bg-teal-50 text-teal-800"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
            )}
          >
            <ModuleIcon
              name={menu.moduleIcon}
              className="size-4.5 shrink-0"
            />
            <span className="flex-1">{menu.moduleName}</span>
          </Link>
        ) : (
          <div className="flex items-center gap-3 px-3 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">
            <ModuleIcon
              name={menu.moduleIcon}
              className="size-4 shrink-0"
              strokeWidth={1.8}
            />
            <span>{menu.moduleName}</span>
          </div>
        )}

        <div className="ml-5 space-y-1 border-l border-slate-200 pl-3">
          {menu.children.map((child) => (
            <ModuleNavItem
              key={child._id}
              menu={{ ...child, children: [] }}
              pathname={pathname}
              onNavigate={onNavigate}
              nested
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <Link
      href={href as Route}
      onClick={onNavigate}
      className={cn(
        "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
        nested && "py-2 text-[13px]",
        active
          ? "bg-teal-50 text-teal-800"
          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
      )}
    >
      <ModuleIcon name={menu.moduleIcon} className="size-4.5 shrink-0" />
      <span className="flex-1">{menu.moduleName}</span>
      {active ? (
        <ChevronRight className="size-3.5 text-teal-600" />
      ) : null}
    </Link>
  );
}

export function Sidebar({ onNavigate, onClose }: SidebarProps) {
  const pathname = usePathname();
  const menuTree = useAppSelector(selectMenuTree);
  const roleName = useAppSelector(selectUserRoleName);

  return (
    <div className="flex h-full w-full flex-col border-r border-slate-200 bg-white/95">
      <div className="flex items-center gap-3 px-5 py-5">
        <BrandMark />
        <div className="min-w-0 flex-1">
          <p className="text-base font-semibold tracking-tight text-slate-950">
            ProScript
          </p>
          <p className="truncate text-xs text-slate-500">Clinic operations</p>
        </div>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            aria-label="Close navigation"
          >
            <X className="size-5" />
          </button>
        ) : null}
      </div>

      <div className="mx-5 h-px bg-slate-200" />

      <nav className="flex-1 overflow-y-auto px-3 py-5" aria-label="Main navigation">
        <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
          Workspace
        </p>

        <Link
          href="/dashboard"
          onClick={onNavigate}
          className={cn(
            "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
            pathname === "/dashboard"
              ? "bg-teal-50 text-teal-800"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
          )}
        >
          <LayoutDashboard className="size-4.5" strokeWidth={1.9} />
          <span>Dashboard</span>
        </Link>

        {menuTree.length > 0 ? (
          <div className="mt-6 space-y-1.5">
            <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              Your modules
            </p>
            {menuTree.map((menu) => (
              <ModuleNavItem
                key={menu._id}
                menu={menu}
                pathname={pathname}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        ) : null}
      </nav>

      <div className="p-4">
        <div className="rounded-2xl border border-teal-100 bg-gradient-to-br from-teal-50 to-emerald-50 p-4">
          <div className="flex items-start gap-3">
            <span className="rounded-lg bg-white/80 p-2 text-teal-700 shadow-sm">
              <ShieldCheck className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-teal-950">{roleName}</p>
              <p className="mt-1 text-[11px] leading-5 text-teal-800/75">
                Modules appear here based on the permissions configured for your
                role.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
