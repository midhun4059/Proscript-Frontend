"use client";

import {
  selectPermissionMenus,
} from "@/features/permissions/permissions.selectors";
import {
  getModuleByKey,
  hasModuleAccess,
} from "@/features/permissions/permissions.utils";
import { useAppSelector } from "@/store/hooks";

export function useCanAccessModule(moduleKey: string): boolean {
  const menus = useAppSelector(selectPermissionMenus);
  const menu = getModuleByKey(menus, moduleKey);

  return menu ? hasModuleAccess(menu) : false;
}

export function useHasComponentPermission(
  moduleKey: string,
  componentKey: string,
): boolean {
  const menus = useAppSelector(selectPermissionMenus);
  const menu = getModuleByKey(menus, moduleKey);

  if (!menu) {
    return false;
  }

  return menu.components.some(
    (component) =>
      component.componentKey === componentKey && component.isEnabled,
  );
}
