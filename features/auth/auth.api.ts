import { apiClient } from "@/lib/api/client";
import type { ApiEnvelope } from "@/lib/api/errors";

import type {
  AuthSessionResponse,
  LoginCredentials,
} from "./auth.types";

export async function loginRequest(
  credentials: LoginCredentials,
): Promise<AuthSessionResponse> {
  const response = await apiClient.post<ApiEnvelope<AuthSessionResponse>>(
    "/auth/login",
    credentials,
  );

  return response.data.data;
}

export async function logoutRequest(): Promise<void> {
  await apiClient.post<ApiEnvelope<Record<string, never>>>("/auth/logout");
}
