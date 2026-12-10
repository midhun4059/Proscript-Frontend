export type PermissionComponent = {
  _id: string;
  componentName: string;
  componentKey: string;
  componentOrder: number;
  isEnabled: boolean;
};

export type PermissionMenu = {
  _id: string;
  moduleName: string;
  moduleKey: string;
  moduleUrl: string | null;
  moduleIcon: string | null;
  menuType: "primary" | "secondary" | string;
  parentModuleId: string | null;
  moduleOrder: number;
  components: PermissionComponent[];
};

export type PermissionRole = {
  _id: string;
  roleName: string;
  description?: string;
  defaultPageModuleId?: string | null;
  isActive?: boolean;
  isSystem?: boolean;
};

export type RolePermissionsData = {
  role: PermissionRole;
  permissionConfigured: boolean;
  isLocked: boolean;
  menus: PermissionMenu[];
};

export type ModuleTreeNode = PermissionMenu & {
  children: PermissionMenu[];
};
