"use client";

import { useEffect, useRef, type ReactNode } from "react";

import { bootstrapAuth } from "@/features/auth/auth.actions";
import { selectAuthStatus } from "@/features/auth/auth.selectors";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

type AuthBootstrapProps = {
  children: ReactNode;
};

export function AuthBootstrap({ children }: AuthBootstrapProps) {
  const dispatch = useAppDispatch();
  const status = useAppSelector(selectAuthStatus);
  const hasStarted = useRef(false);

  useEffect(() => {
    if (hasStarted.current || status !== "idle") {
      return;
    }

    hasStarted.current = true;
    void bootstrapAuth(dispatch);
  }, [dispatch, status]);

  return children;
}
