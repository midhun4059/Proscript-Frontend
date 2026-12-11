"use client";

import { useState } from "react";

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
  const [expanded, setExpanded] = useState(true);
  const href = getModuleHref(menu);
  const active = isCurrentPath(pathname, href);
  const hasChildren = menu.children.length > 0;

  if (hasChildren) {
    return (
      <div>
        <div
          className={cn(
            "flex items-center gap-1 rounded-xl pr-2 transition",
            active
              ? "bg-blue-50 text-blue-700"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              "ml-1 flex size-9 shrink-0 items-center justify-center",
              active ? "text-blue-700" : "text-slate-500",
            )}
          >
            <ModuleIcon name={menu.moduleIcon} className="size-4.5" />
          </span>

          {hasModuleAccess(menu) ? (
            <Link
              href={href as Route}
              onClick={onNavigate}
              className="min-w-0 truncate py-2.5 text-sm font-medium"
            >
              {menu.moduleName}
            </Link>
          ) : (
            <span className="min-w-0 truncate py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">
              {menu.moduleName}
            </span>
          )}

          <button
            type="button"
            onClick={() => setExpanded((current) => !current)}
            aria-expanded={expanded}
            aria-label={
              expanded
                ? `Hide ${menu.moduleName} sub menus`
                : `Show ${menu.moduleName} sub menus`
            }
            title={expanded ? "Hide sub menus" : "Show sub menus"}
            className={cn(
              "ml-1 flex size-6 shrink-0 items-center justify-center rounded-md transition hover:bg-slate-200/80",
              active ? "text-blue-600" : "text-slate-400 hover:text-slate-700",
            )}
          >
            <ChevronRight
              aria-hidden="true"
              className={cn(
                "size-3.5 transition-transform duration-300 ease-out motion-reduce:transition-none",
                expanded && "rotate-90",
              )}
            />
          </button>

          <span className="min-w-0 flex-1" aria-hidden="true" />
        </div>

        <div
          className={cn(
            "grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none",
            expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
          )}
        >
          <div className="min-h-0 overflow-hidden">
            <div className="ml-[1.375rem] space-y-0.5 border-l border-slate-200 py-1 pl-3">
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
        </div>
      </div>
    );
  }

  return (
    <Link
      href={href as Route}
      onClick={onNavigate}
      className={cn(
        "group flex items-center gap-3 rounded-xl px-3 font-medium transition",
        nested ? "gap-2.5 py-2 text-xs" : "py-2.5 text-sm",
        active
          ? "bg-blue-50 text-blue-700"
          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
      )}
    >
      <ModuleIcon name={menu.moduleIcon} className="size-4.5 shrink-0" />
      <span className="flex-1">{menu.moduleName}</span>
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
              ? "bg-blue-50 text-blue-700"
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
