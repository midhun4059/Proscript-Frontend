import { apiClient } from "@/lib/api/client";
import type { ApiEnvelope } from "@/lib/api/errors";

import type {
  CreateUserPayload,
  ManagedUser,
  RoleOption,
  UpdateUserPayload,
  UsersListResponse,
  UsersQuery,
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

export async function getRoleOptions(): Promise<RoleOption[]> {
  const response =
    await apiClient.get<ApiEnvelope<RoleOption[]>>("/roles");

  return response.data.data;
}
