import { apiClient } from "@/lib/api/client";
import type { ApiEnvelope } from "@/lib/api/errors";
import { getMenus } from "@/features/menus/menus.api";

import type {
  CreateRolePayload,
  ManagedRole,
  PermissionMatrixMenu,
  RolePermissionSummariesResponse,
  RolePermissionSummary,
  RolePermissionsResponse,
  RolesQuery,
  SavePermissionsPayload,
  UpdateRolePayload,
} from "./roles.types";

export async function getRoles(): Promise<ManagedRole[]> {
  const response = await apiClient.get<ApiEnvelope<ManagedRole[]>>("/roles");

  return response.data.data;
}

export async function getRolePermissionSummariesList(
  query: RolesQuery = {},
): Promise<RolePermissionSummariesResponse> {
  const response = await apiClient.get<ApiEnvelope<RolePermissionSummariesResponse>>(
    "/permissions/roles",
    { params: query },
  );

  return response.data.data;
}

export async function getRoleById(roleId: string): Promise<ManagedRole> {
  const response = await apiClient.get<ApiEnvelope<ManagedRole>>(
    `/roles/${encodeURIComponent(roleId)}`,
  );

  return response.data.data;
}

export async function createRole(
  payload: CreateRolePayload,
): Promise<ManagedRole> {
  const response = await apiClient.post<ApiEnvelope<ManagedRole>>(
    "/roles",
    payload,
  );

  return response.data.data;
}

export async function updateRole(
  roleId: string,
  payload: UpdateRolePayload,
): Promise<ManagedRole> {
  const response = await apiClient.patch<
    ApiEnvelope<{ role: ManagedRole; changed: boolean }>
  >(`/roles/${encodeURIComponent(roleId)}`, payload);

  return response.data.data.role;
}

export async function updateRoleStatus(
  roleId: string,
  isActive: boolean,
): Promise<ManagedRole> {
  const response = await apiClient.patch<
    ApiEnvelope<{ role: ManagedRole; changed: boolean }>
  >(`/roles/${encodeURIComponent(roleId)}/status`, { isActive });

  return response.data.data.role;
}

export async function getRolePermissionSummaries(): Promise<
  RolePermissionSummary[]
> {
  const response = await apiClient.get<ApiEnvelope<RolePermissionSummary[]>>(
    "/permissions/roles",
  );

  return response.data.data;
}

export async function getRolePermissions(
  roleId: string,
): Promise<RolePermissionsResponse> {
  const response = await apiClient.get<ApiEnvelope<RolePermissionsResponse>>(
    `/permissions/roles/${encodeURIComponent(roleId)}`,
  );

  return response.data.data;
}

export async function createRolePermissions(
  roleId: string,
  payload: SavePermissionsPayload,
): Promise<RolePermissionsResponse> {
  const response = await apiClient.post<ApiEnvelope<RolePermissionsResponse>>(
    `/permissions/roles/${encodeURIComponent(roleId)}`,
    payload,
  );

  return response.data.data;
}

export async function updateRolePermissions(
  roleId: string,
  payload: SavePermissionsPayload,
): Promise<RolePermissionsResponse> {
  const response = await apiClient.patch<ApiEnvelope<RolePermissionsResponse>>(
    `/permissions/roles/${encodeURIComponent(roleId)}`,
    payload,
  );

  return response.data.data;
}

/**
 * Builds the permission matrix catalog from the active menus. The permission
 * creation endpoint requires every active component to be submitted, so this
 * includes components that start disabled.
 */
export async function getPermissionCatalog(
  enabled: boolean,
): Promise<PermissionMatrixMenu[]> {
  const menus = await getMenus();

  return menus
    .filter((menu) => menu.isActive)
    .sort((left, right) => left.moduleOrder - right.moduleOrder)
    .map((menu) => ({
      _id: menu._id,
      moduleName: menu.moduleName,
      moduleKey: menu.moduleKey,
      moduleUrl: menu.moduleUrl,
      moduleIcon: menu.moduleIcon,
      menuType: menu.menuType,
      parentModuleId: menu.parentModuleId,
      moduleOrder: menu.moduleOrder,
      components: menu.components.flatMap((component) =>
        component._id
          ? [
              {
                _id: component._id,
                componentName: component.componentName,
                componentKey: component.componentKey,
                componentOrder: component.componentOrder,
                isEnabled: enabled,
              },
            ]
          : [],
      ),
    }));
}
