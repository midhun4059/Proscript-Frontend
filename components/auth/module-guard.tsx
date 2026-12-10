"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { Route } from "next";

import { FullPageLoader } from "@/components/ui/full-page-loader";
import { selectAuthStatus } from "@/features/auth/auth.selectors";
import {
  selectCanAccessModule,
  selectPermissions,
} from "@/features/permissions/permissions.selectors";
import { APP_ROUTES } from "@/lib/routes/app-routes";
import { useAppSelector } from "@/store/hooks";

type ModuleGuardProps = {
  moduleKey: string;
  children: ReactNode;
};

/**
 * UI-level guard for real feature routes. The backend still enforces access;
 * this only prevents rendering a screen the current role cannot use.
 */
export function ModuleGuard({ moduleKey, children }: ModuleGuardProps) {
  const router = useRouter();
  const status = useAppSelector(selectAuthStatus);
  const permissions = useAppSelector(selectPermissions);
  const accessible = useAppSelector((state) =>
    selectCanAccessModule(state, moduleKey),
  );

  useEffect(() => {
    if (status === "authenticated" && permissions && !accessible) {
      router.replace(APP_ROUTES.unauthorized as Route);
    }
  }, [accessible, permissions, router, status]);

  if (status !== "authenticated" || !permissions || !accessible) {
    return <FullPageLoader message="Checking module access..." />;
  }

  return children;
}
