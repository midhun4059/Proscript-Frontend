import { APP_ROUTES } from "@/lib/routes/app-routes";
import { getModuleHref } from "@/lib/routes/module-routes";

import type {
  ModuleTreeNode,
  PermissionMenu,
  RolePermissionsData,
} from "./permissions.types";

export function hasModuleAccess(menu: PermissionMenu): boolean {
  return menu.components.some((component) => component.isEnabled);
}

export function getEnabledComponents(menu: PermissionMenu) {
  return menu.components.filter((component) => component.isEnabled);
}

export function formatComponentKey(componentKey: string): string {
  const words = componentKey.replace(/[_-]+/g, " ").trim();

  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function getAccessibleMenus(
  menus: PermissionMenu[],
): PermissionMenu[] {
  return [...menus]
    .filter(hasModuleAccess)
    .sort((left, right) => left.moduleOrder - right.moduleOrder);
}

export function getModuleByKey(
  menus: PermissionMenu[],
  moduleKey: string,
): PermissionMenu | null {
  return menus.find((menu) => menu.moduleKey === moduleKey) ?? null;
}

export function getParentMenu(
  menus: PermissionMenu[],
  menu: PermissionMenu | null,
): PermissionMenu | null {
  if (!menu?.parentModuleId) {
    return null;
  }

  return menus.find((item) => item._id === menu.parentModuleId) ?? null;
}

export function buildMenuTree(menus: PermissionMenu[]): ModuleTreeNode[] {
  const orderedMenus = [...menus].sort(
    (left, right) => left.moduleOrder - right.moduleOrder,
  );

  const childrenByParent = new Map<string, PermissionMenu[]>();

  for (const menu of orderedMenus) {
    if (!menu.parentModuleId) {
      continue;
    }

    const current = childrenByParent.get(menu.parentModuleId) ?? [];
    current.push(menu);
    childrenByParent.set(menu.parentModuleId, current);
  }

  return orderedMenus
    .filter((menu) => menu.menuType !== "secondary" || !menu.parentModuleId)
    .map((menu) => {
      const children = (childrenByParent.get(menu._id) ?? []).filter(
        hasModuleAccess,
      );

      if (!hasModuleAccess(menu) && children.length === 0) {
        return null;
      }

      return {
        ...menu,
        children,
      };
    })
    .filter((menu): menu is ModuleTreeNode => menu !== null);
}

export function getLandingPath(
  permissions: RolePermissionsData | null,
): string {
  if (!permissions) {
    return APP_ROUTES.dashboard;
  }

  const accessibleMenus = getAccessibleMenus(permissions.menus);
  const defaultModuleId = permissions.role.defaultPageModuleId;

  if (defaultModuleId) {
    const defaultModule = accessibleMenus.find(
      (menu) => menu._id === defaultModuleId,
    );

    if (defaultModule) {
      return getModuleHref(defaultModule);
    }
  }

  const firstPrimary = accessibleMenus.find(
    (menu) => menu.menuType === "primary",
  );

  if (firstPrimary) {
    return getModuleHref(firstPrimary);
  }

  return accessibleMenus[0]
    ? getModuleHref(accessibleMenus[0])
    : APP_ROUTES.dashboard;
}
