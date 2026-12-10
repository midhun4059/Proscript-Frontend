import axios from "axios";

import type { AuthSessionResponse } from "@/features/auth/auth.types";
import { tokenStore } from "@/lib/auth/token-store";

import type { ApiEnvelope } from "./errors";

const baseURL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5000/api";

/**
 * A separate client is used for refresh so this request cannot recursively
 * enter the 401 interceptor on the main API client.
 */
const refreshClient = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

let refreshPromise: Promise<AuthSessionResponse> | null = null;

/**
 * Single-flight refresh shared by session bootstrap and concurrent 401s.
 */
export function refreshSession(): Promise<AuthSessionResponse> {
  if (!refreshPromise) {
    refreshPromise = refreshClient
      .post<ApiEnvelope<AuthSessionResponse>>("/auth/refresh-token")
      .then((response) => {
        const session = response.data.data;
        tokenStore.set(session.accessToken);
        return session;
      })
      .catch((error: unknown) => {
        tokenStore.clear();
        throw error;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}
