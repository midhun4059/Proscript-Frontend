import { apiClient } from "@/lib/api/client";
import type { ApiEnvelope } from "@/lib/api/errors";

import type {
  ComponentDeletionImpact,
  ManagedMenu,
  MenusListResponse,
  MenusQuery,
  SaveMenuPayload,
} from "./menus.types";

export async function getMenus(): Promise<ManagedMenu[]> {
  const response = await apiClient.get<ApiEnvelope<ManagedMenu[]>>("/menus");

  return response.data.data;
}

export async function getMenusList(
  query: MenusQuery = {},
): Promise<MenusListResponse> {
  const response = await apiClient.get<ApiEnvelope<MenusListResponse>>(
    "/menus",
    { params: query },
  );

  return response.data.data;
}

export async function getMenuById(menuId: string): Promise<ManagedMenu> {
  const response = await apiClient.get<ApiEnvelope<ManagedMenu>>(
    `/menus/${encodeURIComponent(menuId)}`,
  );

  return response.data.data;
}

export async function createMenu(
  payload: SaveMenuPayload,
): Promise<ManagedMenu> {
  const response = await apiClient.post<ApiEnvelope<ManagedMenu>>(
    "/menus",
    payload,
  );

  return response.data.data;
}

export async function updateMenu(
  menuId: string,
  payload: SaveMenuPayload,
): Promise<ManagedMenu> {
  const response = await apiClient.patch<ApiEnvelope<ManagedMenu>>(
    `/menus/${encodeURIComponent(menuId)}`,
    payload,
  );

  return response.data.data;
}

export async function updateMenuStatus(
  menuId: string,
  isActive: boolean,
): Promise<ManagedMenu> {
  const response = await apiClient.patch<ApiEnvelope<ManagedMenu>>(
    `/menus/${encodeURIComponent(menuId)}/status`,
    { isActive },
  );

  return response.data.data;
}

export async function getComponentDeletionImpact(
  menuId: string,
  componentId: string,
): Promise<ComponentDeletionImpact> {
  const response = await apiClient.get<ApiEnvelope<ComponentDeletionImpact>>(
    `/menus/${encodeURIComponent(menuId)}/components/${encodeURIComponent(
      componentId,
    )}/deletion-impact`,
  );

  return response.data.data;
}

export async function deleteMenuComponent(
  menuId: string,
  componentId: string,
): Promise<void> {
  await apiClient.delete(
    `/menus/${encodeURIComponent(menuId)}/components/${encodeURIComponent(
      componentId,
    )}`,
  );
}
