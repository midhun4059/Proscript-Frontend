export type PermissionComponent = {
  componentKey: string;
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
  defaultPageModuleId: string | null;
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
