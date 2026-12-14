import type {
  ManagedRole,
  PermissionMatrixMenu,
  PermissionMenuNode,
  PermissionMenuState,
  PermissionPayloadItem,
  PermissionSelection,
  PermissionStats,
  RolePermissionsResponse,
} from "./roles.types";
import type { RoleFormValues } from "./roles.validation";

export function buildPermissionTree(
  menus: PermissionMatrixMenu[],
): PermissionMenuNode[] {
  const ordered = [...menus].sort(
    (left, right) => left.moduleOrder - right.moduleOrder,
  );

  const childrenByParent = new Map<string, PermissionMatrixMenu[]>();

  for (const menu of ordered) {
    if (!menu.parentModuleId) {
      continue;
    }

    const current = childrenByParent.get(menu.parentModuleId) ?? [];
    current.push(menu);
    childrenByParent.set(menu.parentModuleId, current);
  }

  function toNode(
    menu: PermissionMatrixMenu,
    ancestors: Set<string>,
  ): PermissionMenuNode {
    const nextAncestors = new Set(ancestors);
    nextAncestors.add(menu._id);

    const children = (childrenByParent.get(menu._id) ?? [])
      .filter((child) => !nextAncestors.has(child._id))
      .map((child) => toNode(child, nextAncestors));

    const toggleComponentIds = [
      ...menu.components.map((component) => component._id),
      ...children.flatMap((child) => child.toggleComponentIds),
    ];

    return {
      ...menu,
      children,
      toggleComponentIds,
    };
  }

  const roots = ordered.filter(
    (menu) => menu.menuType !== "secondary" || !menu.parentModuleId,
  );

  const seen = new Set<string>();

  return roots.flatMap((menu) => {
    if (seen.has(menu._id)) {
      return [];
    }

    seen.add(menu._id);

    return [toNode(menu, new Set())];
  });
}

export function emptyPermissionSelection(
  menus: PermissionMatrixMenu[],
): PermissionSelection {
  const selection: PermissionSelection = {};

  for (const menu of menus) {
    for (const component of menu.components) {
      selection[component._id] = false;
    }
  }

  return selection;
}

export function selectionFromMenus(
  menus: PermissionMatrixMenu[],
): PermissionSelection {
  const selection: PermissionSelection = {};

  for (const menu of menus) {
    for (const component of menu.components) {
      selection[component._id] = component.isEnabled;
    }
  }

  return selection;
}

export function setComponentsEnabled(
  selection: PermissionSelection,
  componentIds: string[],
  enabled: boolean,
): PermissionSelection {
  const next = { ...selection };

  for (const componentId of componentIds) {
    next[componentId] = enabled;
  }

  return next;
}

export function getMenuSelectionState(
  componentIds: string[],
  selection: PermissionSelection,
): PermissionMenuState {
  const total = componentIds.length;
  const enabled = componentIds.filter((id) => selection[id] === true).length;

  return {
    enabled,
    total,
    all: total > 0 && enabled === total,
    none: enabled === 0,
    some: enabled > 0 && enabled < total,
  };
}

export function buildPermissionsPayload(
  menus: PermissionMatrixMenu[],
  selection: PermissionSelection,
): PermissionPayloadItem[] {
  return menus.flatMap((menu) =>
    menu.components.map((component) => ({
      moduleId: menu._id,
      componentId: component._id,
      isEnabled: selection[component._id] === true,
    })),
  );
}

export function getPermissionStats(
  menus: PermissionMatrixMenu[],
  selection: PermissionSelection,
): PermissionStats {
  let totalComponents = 0;
  let enabledComponents = 0;
  let accessibleMenus = 0;

  for (const menu of menus) {
    let menuEnabled = false;

    for (const component of menu.components) {
      totalComponents += 1;

      if (selection[component._id] === true) {
        enabledComponents += 1;
        menuEnabled = true;
      }
    }

    if (menuEnabled) {
      accessibleMenus += 1;
    }
  }

  return {
    totalMenus: menus.length,
    totalComponents,
    enabledComponents,
    accessibleMenus,
  };
}

export function getDefaultPageOptions(
  menus: PermissionMatrixMenu[],
): { value: string; label: string }[] {
  const tree = buildPermissionTree(menus);
  const options: { value: string; label: string }[] = [];

  function walk(nodes: PermissionMenuNode[], depth: number) {
    for (const node of nodes) {
      const prefix = depth > 0 ? `${"— ".repeat(depth)}` : "";

      options.push({
        value: node._id,
        label: `${prefix}${node.moduleName}`,
      });

      walk(node.children, depth + 1);
    }
  }

  walk(tree, 0);

  return options;
}

export function toManagedRole(
  result: RolePermissionsResponse,
): ManagedRole {
  return {
    _id: result.role._id,
    roleName: result.role.roleName,
    description: result.role.description,
    defaultPageModuleId: result.role.defaultPageModuleId ?? null,
    isSystem: result.role.isSystem,
    isActive: result.role.isActive ?? true,
  };
}

type RoleDefaultPageSource = {
  defaultPageModuleId?: ManagedRole["defaultPageModuleId"];
};

export function getRoleDefaultPageId(role: RoleDefaultPageSource): string {
  if (!role.defaultPageModuleId) {
    return "";
  }

  return typeof role.defaultPageModuleId === "string"
    ? role.defaultPageModuleId
    : role.defaultPageModuleId._id;
}

export function getRoleDefaultPageLabel(role: RoleDefaultPageSource): string {
  if (!role.defaultPageModuleId) {
    return "No default page";
  }

  if (typeof role.defaultPageModuleId === "string") {
    return "Menu unavailable";
  }

  return role.defaultPageModuleId.moduleName ?? "Menu unavailable";
}

export function buildRolePayload(values: RoleFormValues) {
  return {
    roleName: values.roleName.trim(),
    description: values.description.trim(),
    defaultPageModuleId: values.defaultPageModuleId || null,
  };
}


export function matchesRoleSearch(
  role: {
    roleName: string;
    description?: string;
    defaultPageModuleId?: ManagedRole["defaultPageModuleId"];
  },
  search: string,
): boolean {
  const term = search.trim().toLowerCase();

  if (term.length === 0) {
    return true;
  }

  return (
    role.roleName.toLowerCase().includes(term) ||
    (role.description ?? "").toLowerCase().includes(term) ||
    getRoleDefaultPageLabel(role).toLowerCase().includes(term)
  );
}
