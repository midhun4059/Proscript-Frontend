"use client";

import type { ReactNode } from "react";
import { Provider } from "react-redux";
import { Toaster } from "sonner";

import { store } from "@/store";

import { AuthBootstrap } from "./auth/auth-bootstrap";

type ProvidersProps = {
  children: ReactNode;
};

export function Providers({ children }: ProvidersProps) {
  return (
    <Provider store={store}>
      <AuthBootstrap>{children}</AuthBootstrap>
      <Toaster position="bottom-right" richColors closeButton />
    </Provider>
  );
}
