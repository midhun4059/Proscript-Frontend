"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Route } from "next";
import { Layers3, Package } from "lucide-react";

import { cn } from "@/lib/utils/cn";

const tabs = [
  {
    href: "/stock" as Route,
    label: "Stock items",
    icon: Package,
  },
  {
    href: "/stock/batches" as Route,
    label: "Batches",
    icon: Layers3,
  },
];

type StockTabSection = "items" | "batches";

/**
 * Shared stock mode toggle. It lives in the stock layout, so it stays mounted
 * while navigating between stock routes and can animate every mode change.
 */
export function StockTabs() {
  const pathname = usePathname();
  const activeSection: StockTabSection = pathname.startsWith("/stock/batches")
    ? "batches"
    : "items";

  return (
    <nav
      aria-label="Stock management sections"
      data-mode={activeSection}
      className={cn(
        "relative inline-grid grid-cols-2 rounded-xl border bg-white p-1 transition-[border-color,box-shadow] duration-500 ease-out motion-reduce:transition-none",
        activeSection === "batches"
          ? "border-emerald-200 shadow-[0_14px_32px_-20px_rgba(5,150,105,0.65)]"
          : "border-blue-200 shadow-[0_14px_32px_-20px_rgba(37,99,235,0.65)]",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] transition-transform duration-500 ease-out will-change-transform motion-reduce:transition-none",
          activeSection === "batches" ? "translate-x-full" : "translate-x-0",
        )}
      >
        <span
          className={cn(
            "absolute inset-0 rounded-lg bg-gradient-to-r from-blue-600 via-blue-600 to-sky-500 shadow-[0_10px_22px_-8px_rgba(37,99,235,0.7)] ring-1 ring-white/20 transition-opacity duration-300 ring-inset motion-reduce:transition-none",
            activeSection === "items" ? "opacity-100" : "opacity-0",
          )}
        />
        <span
          className={cn(
            "absolute inset-0 rounded-lg bg-gradient-to-r from-emerald-600 via-emerald-600 to-green-500 shadow-[0_10px_22px_-8px_rgba(5,150,105,0.7)] ring-1 ring-white/20 transition-opacity duration-300 ring-inset motion-reduce:transition-none",
            activeSection === "batches" ? "opacity-100" : "opacity-0",
          )}
        />
      </span>

      {tabs.map((tab) => {
        const active =
          tab.href === "/stock/batches"
            ? activeSection === "batches"
            : activeSection === "items";
        const Icon = tab.icon;

        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group relative z-10 inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors duration-300",
              active
                ? "text-white"
                : activeSection === "batches"
                  ? "text-slate-600 hover:text-emerald-700"
                  : "text-slate-600 hover:text-blue-700",
            )}
          >
            <Icon
              className={cn(
                "size-4 transition-transform duration-300 ease-out group-hover:scale-110",
                active && "scale-105",
              )}
            />
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
