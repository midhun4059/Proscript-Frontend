"use client";

import { KeyRound, Layers3, LayoutGrid } from "lucide-react";

import type {
  PermissionMatrixMenu,
  PermissionSelection,
} from "../roles.types";
import { getPermissionStats } from "../roles.utils";

type RolePermissionStatsProps = {
  menus: PermissionMatrixMenu[];
  selection: PermissionSelection;
};

export function RolePermissionStats({
  menus,
  selection,
}: RolePermissionStatsProps) {
  const stats = getPermissionStats(menus, selection);

  const cards = [
    {
      label: "Total menus",
      value: stats.totalMenus,
      hint: `${stats.accessibleMenus} with access`,
      icon: <LayoutGrid className="size-5" />,
      iconClassName: "bg-slate-100 text-slate-600",
    },
    {
      label: "Total components",
      value: stats.totalComponents,
      hint: "Across all active menus",
      icon: <Layers3 className="size-5" />,
      iconClassName: "bg-teal-50 text-teal-700",
    },
    {
      label: "Enabled components",
      value: stats.enabledComponents,
      hint:
        stats.totalComponents > 0
          ? `${Math.round(
              (stats.enabledComponents / stats.totalComponents) * 100,
            )}% of the catalog`
          : "No components available",
      icon: <KeyRound className="size-5" />,
      iconClassName: "bg-emerald-50 text-emerald-700",
    },
  ];

  return (
    <section className="grid gap-4 sm:grid-cols-3">
      {cards.map((card) => (
        <div
          key={card.label}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                {card.label}
              </p>
              <p className="mt-2 text-2xl font-semibold text-slate-950">
                {card.value}
              </p>
              <p className="mt-1 truncate text-[11px] text-slate-500">
                {card.hint}
              </p>
            </div>
            <span className={`rounded-xl p-3 ${card.iconClassName}`}>
              {card.icon}
            </span>
          </div>
        </div>
      ))}
    </section>
  );
}
