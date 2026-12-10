import { createSelector } from "@reduxjs/toolkit";

import type { RootState } from "@/store";

import {
  buildMenuTree,
  getAccessibleMenus,
  getModuleByKey,
  hasModuleAccess,
} from "./permissions.utils";

export const selectPermissions = (state: RootState) => state.auth.permissions;

export const selectPermissionMenus = createSelector(
  [selectPermissions],
  (permissions) => permissions?.menus ?? [],
);

export const selectAccessibleMenus = createSelector(
  [selectPermissionMenus],
  getAccessibleMenus,
);

export const selectMenuTree = createSelector(
  [selectPermissionMenus],
  buildMenuTree,
);

export const selectPermissionRole = createSelector(
  [selectPermissions],
  (permissions) => permissions?.role ?? null,
);

export const selectPermissionConfigured = createSelector(
  [selectPermissions],
  (permissions) => permissions?.permissionConfigured ?? false,
);

export const selectIsLockedRole = createSelector(
  [selectPermissions],
  (permissions) => permissions?.isLocked ?? false,
);

export const selectCanAccessModule = (
  state: RootState,
  moduleKey: string,
): boolean => {
  const menu = getModuleByKey(selectPermissionMenus(state), moduleKey);
  return menu ? hasModuleAccess(menu) : false;
};
