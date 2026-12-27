import { apiClient } from "@/lib/api/client";
import type { ApiEnvelope } from "@/lib/api/errors";

import type {
  ChangePasswordPayload,
  CreateUserPayload,
  ManagedUser,
  RoleOption,
  UpdateUserPayload,
  UsersListResponse,
  UsersQuery,
  VerifyPasswordPayload,
} from "./users.types";

export async function getUsers(): Promise<ManagedUser[]> {
  const response = await apiClient.get<ApiEnvelope<ManagedUser[]>>("/users");

  return response.data.data;
}

export async function getUsersList(
  query: UsersQuery = {},
): Promise<UsersListResponse> {
  const response = await apiClient.get<ApiEnvelope<UsersListResponse>>(
    "/users",
    { params: query },
  );

  return response.data.data;
}

export async function getUserById(userId: string): Promise<ManagedUser> {
  const response = await apiClient.get<ApiEnvelope<ManagedUser>>(
    `/users/${encodeURIComponent(userId)}`,
  );

  return response.data.data;
}

export async function getCurrentUser(): Promise<ManagedUser> {
  const response =
    await apiClient.get<ApiEnvelope<ManagedUser>>("/users/me");

  return response.data.data;
}

export async function createUser(
  payload: CreateUserPayload,
): Promise<ManagedUser> {
  const response = await apiClient.post<ApiEnvelope<ManagedUser>>(
    "/users",
    payload,
  );

  return response.data.data;
}

export async function updateUser(
  userId: string,
  payload: UpdateUserPayload,
): Promise<ManagedUser> {
  
  const response = await apiClient.patch<ApiEnvelope<ManagedUser>>(
    `/users/${encodeURIComponent(userId)}`,
    payload,
  );

  return response.data.data;
}

export async function updateUserStatus(
  userId: string,
  isActive: boolean,
): Promise<ManagedUser> {
  const response = await apiClient.patch<ApiEnvelope<ManagedUser>>(
    `/users/${encodeURIComponent(userId)}/status`,
    { isActive },
  );

  return response.data.data;
}

export async function verifyUserPassword(
  userId: string,
  payload: VerifyPasswordPayload,
): Promise<void> {
  await apiClient.post<ApiEnvelope<{ verified: boolean }>>(
    `/users/${encodeURIComponent(userId)}/verify-password`,
    payload,
  );
}

export async function changeUserPassword(
  userId: string,
  payload: ChangePasswordPayload,
): Promise<ManagedUser> {
  const response = await apiClient.patch<ApiEnvelope<ManagedUser>>(
    `/users/${encodeURIComponent(userId)}/password`,
    payload,
  );

  return response.data.data;
}

export async function getRoleOptions(): Promise<RoleOption[]> {
  const response =
    await apiClient.get<ApiEnvelope<RoleOption[]>>("/roles");

  return response.data.data;
}
