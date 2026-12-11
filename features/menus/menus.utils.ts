import type {
  ManagedMenu,
  MenuType,
  SaveMenuPayload,
} from "./menus.types";

export function slugifyKey(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 60);
}

export function getMenuTypeLabel(menuType: MenuType | string): string {
  return menuType === "secondary" ? "Sub menu" : "Primary";
}

export function getMenuLookup(menus: ManagedMenu[]): Map<string, ManagedMenu> {
  return new Map(menus.map((menu) => [menu._id, menu]));
}

export function getParentMenuName(
  menus: ManagedMenu[],
  menu: ManagedMenu,
): string {
  if (!menu.parentModuleId) {
    return "—";
  }

  return (
    menus.find((item) => item._id === menu.parentModuleId)?.moduleName ??
    "Unknown parent"
  );
}

export function getChildren(
  menus: ManagedMenu[],
  menuId: string,
): ManagedMenu[] {
  return menus
    .filter((menu) => menu.parentModuleId === menuId)
    .sort((left, right) => left.moduleOrder - right.moduleOrder);
}

export function getActiveChildCount(
  menus: ManagedMenu[],
  menuId: string,
): number {
  return getChildren(menus, menuId).filter((child) => child.isActive).length;
}

export function getNextModuleOrder(
  menus: ManagedMenu[],
  parentModuleId: string | null,
  excludeMenuId?: string,
): number {
  const siblings = menus.filter(
    (menu) =>
      (menu.parentModuleId ?? null) === parentModuleId &&
      menu._id !== excludeMenuId,
  );

  return siblings.reduce((max, menu) => Math.max(max, menu.moduleOrder), 0) + 1;
}

export function getNextComponentOrder(
  components: Array<{ componentOrder: number | string }>,
): number {
  return (
    components.reduce(
      (max, component) =>
        Math.max(max, Number(component.componentOrder) || 0),
      0,
    ) + 1
  );
}

export function getParentOptions(
  menus: ManagedMenu[],
  excludeMenuId?: string,
): ManagedMenu[] {
  return menus
    .filter(
      (menu) =>
        menu.menuType === "primary" &&
        menu.isActive &&
        menu._id !== excludeMenuId,
    )
    .sort((left, right) => left.moduleOrder - right.moduleOrder);
}

export function matchesMenuFilters(
  menu: ManagedMenu,
  filters: {
    search: string;
    type: "all" | MenuType;
    status: "all" | "active" | "inactive";
  },
): boolean {
  const search = filters.search.trim().toLowerCase();

  if (
    search.length > 0 &&
    !menu.moduleName.toLowerCase().includes(search) &&
    !menu.moduleKey.toLowerCase().includes(search) &&
    !(menu.moduleUrl ?? "").toLowerCase().includes(search)
  ) {
    return false;
  }

  if (filters.type !== "all" && menu.menuType !== filters.type) {
    return false;
  }

  if (filters.status === "active" && !menu.isActive) {
    return false;
  }

  if (filters.status === "inactive" && menu.isActive) {
    return false;
  }

  return true;
}

export function toMenuPayload(values: {
  moduleName: string;
  moduleKey: string;
  moduleUrl: string;
  moduleIcon: string;
  menuType: MenuType;
  parentModuleId: string;
  moduleOrder: string;
  components: {
    _id?: string;
    componentName: string;
    componentKey: string;
    componentOrder: string;
  }[];
}): SaveMenuPayload {
  return {
    moduleName: values.moduleName.trim(),
    moduleKey: values.moduleKey.trim().toLowerCase(),
    moduleUrl: values.moduleUrl.trim() || null,
    moduleIcon: values.moduleIcon || null,
    menuType: values.menuType,
    parentModuleId:
      values.menuType === "secondary" ? values.parentModuleId : null,
    moduleOrder: Number(values.moduleOrder),
    components: values.components.map((component) => ({
      ...(component._id ? { _id: component._id } : {}),
      componentName: component.componentName.trim(),
      componentKey: component.componentKey.trim().toLowerCase(),
      componentOrder: Number(component.componentOrder),
    })),
  };
}
