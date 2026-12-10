import { apiClient } from "@/lib/api/client";
import type { ApiEnvelope } from "@/lib/api/errors";

import type { RolePermissionsData } from "./permissions.types";

export async function getMyPermissions(): Promise<RolePermissionsData> {
  const response = await apiClient.get<ApiEnvelope<RolePermissionsData>>(
    "/auth/me/permissions",
  );

  return response.data.data;
}
