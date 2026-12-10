"use client";

import { useEffect, useState, type ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";

type AppShellProps = {
  children: ReactNode;
};

export function AppShell({ children }: AppShellProps) {
  const [mobileNavigationOpen, setMobileNavigationOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;

    if (mobileNavigationOpen) {
      document.body.style.overflow = "hidden";
    }

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileNavigationOpen]);

  function toggleSidebar() {
    setSidebarCollapsed((current) => !current);
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <aside
        id="app-sidebar"
        aria-hidden={sidebarCollapsed ? true : undefined}
        inert={sidebarCollapsed ? true : undefined}
        className={cn(
          "fixed inset-y-0 left-0 z-40 hidden w-72 transition-transform duration-300 ease-in-out motion-reduce:transition-none lg:block",
          sidebarCollapsed ? "-translate-x-full" : "translate-x-0",
        )}
      >
        <Sidebar onClose={toggleSidebar} />
      </aside>

      <div
        aria-hidden={!mobileNavigationOpen}
        inert={!mobileNavigationOpen ? true : undefined}
        className={cn(
          "fixed inset-0 z-50 lg:hidden",
          mobileNavigationOpen ? "pointer-events-auto" : "pointer-events-none",
        )}
      >
        <button
          type="button"
          onClick={() => setMobileNavigationOpen(false)}
          tabIndex={mobileNavigationOpen ? 0 : -1}
          className={cn(
            "absolute inset-0 bg-slate-950/35 backdrop-blur-sm transition-opacity duration-300 ease-in-out motion-reduce:transition-none",
            mobileNavigationOpen ? "opacity-100" : "opacity-0",
          )}
          aria-label="Close navigation overlay"
        />
        <div
          className={cn(
            "absolute inset-y-0 left-0 w-[min(20rem,88vw)] shadow-2xl transition-transform duration-300 ease-in-out motion-reduce:transition-none",
            mobileNavigationOpen ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <Sidebar
            onClose={() => setMobileNavigationOpen(false)}
            onNavigate={() => setMobileNavigationOpen(false)}
          />
        </div>
      </div>

      <div
        className={cn(
          "transition-[padding] duration-300 ease-in-out motion-reduce:transition-none",
          sidebarCollapsed ? "lg:pl-0" : "lg:pl-72",
        )}
      >
        <Topbar
          onOpenMenu={() => setMobileNavigationOpen(true)}
          onShowSidebar={() => setSidebarCollapsed(false)}
          sidebarCollapsed={sidebarCollapsed}
        />
        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
