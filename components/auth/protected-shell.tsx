"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { Route } from "next";

import { SessionErrorState } from "@/components/auth/session-error-state";
import { AppShell } from "@/components/layout/app-shell";
import { FullPageLoader } from "@/components/ui/full-page-loader";
import { bootstrapAuth, logoutUser } from "@/features/auth/auth.actions";
import {
  selectAuthError,
  selectAuthStatus,
} from "@/features/auth/auth.selectors";
import { APP_ROUTES } from "@/lib/routes/app-routes";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

type ProtectedShellProps = {
  children: ReactNode;
};

export function ProtectedShell({ children }: ProtectedShellProps) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const status = useAppSelector(selectAuthStatus);
  const error = useAppSelector(selectAuthError);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace(APP_ROUTES.login as Route);
    }
  }, [router, status]);

  if (status === "error") {
    return (
      <SessionErrorState
        message={error}
        onRetry={() => void bootstrapAuth(dispatch)}
        onLogout={() => void logoutUser(dispatch)}
      />
    );
  }

  if (status !== "authenticated") {
    return <FullPageLoader message="Checking your secure session..." />;
  }

  return <AppShell>{children}</AppShell>;
}
