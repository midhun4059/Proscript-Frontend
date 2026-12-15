export type RoleDefaultPageReference = {
  _id: string;
  moduleName?: string;
  moduleUrl?: string | null;
};

export type ManagedRole = {
  _id: string;
  roleName: string;
  description?: string;
  defaultPageModuleId: RoleDefaultPageReference | string | null;
  isSystem?: boolean;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type RolePermissionSummary = {
  _id: string;
  roleName: string;
  description?: string;
  defaultPageModuleId?: RoleDefaultPageReference | string | null;
  isSystem?: boolean;
  isActive?: boolean;
  permissionCount: number;
  permissionConfigured: boolean;
  isLocked: boolean;
};

export type PermissionMatrixComponent = {
  _id: string;
  componentName: string;
  componentKey: string;
  componentOrder: number;
  isEnabled: boolean;
};

export type PermissionMatrixMenu = {
  _id: string;
  moduleName: string;
  moduleKey: string;
  moduleUrl: string | null;
  moduleIcon: string | null;
  menuType: string;
  parentModuleId: string | null;
  moduleOrder: number;
  components: PermissionMatrixComponent[];
};

export type RolePermissionsResponse = {
  role: {
    _id: string;
    roleName: string;
    description?: string;
    defaultPageModuleId?: string | null;
    isSystem?: boolean;
    isActive?: boolean;
  };
  permissionConfigured: boolean;
  isLocked: boolean;
  menus: PermissionMatrixMenu[];
};

export type PermissionSelection = Record<string, boolean>;

export type PermissionPayloadItem = {
  moduleId: string;
  componentId: string;
  isEnabled: boolean;
};

export type SavePermissionsPayload = {
  permissions: PermissionPayloadItem[];
};

export type CreateRolePayload = {
  roleName: string;
  description?: string;
  defaultPageModuleId: string | null;
};

export type UpdateRolePayload = CreateRolePayload;

export type RoleListRow = ManagedRole & {
  permissionCount: number;
  permissionConfigured: boolean;
  isLocked: boolean;
};

export type PermissionMenuNode = PermissionMatrixMenu & {
  children: PermissionMenuNode[];
  toggleComponentIds: string[];
};

export type PermissionMenuState = {
  enabled: number;
  total: number;
  all: boolean;
  none: boolean;
  some: boolean;
};

export type PermissionStats = {
  totalMenus: number;
  totalComponents: number;
  enabledComponents: number;
  accessibleMenus: number;
};

export type RolesPagination = {
  totalRoles: number;
  currentPage: number;
  totalPages: number;
  limit: number;
};

export type RolesSummary = {
  totalRoles: number;
  activeRoles: number;
  inactiveRoles: number;
  configuredRoles?: number;
  pendingRoles?: number;
};

export type RolePermissionSummariesResponse = {
  roles: RolePermissionSummary[];
  pagination: RolesPagination;
  summary?: RolesSummary;
};

export type RolesQuery = {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
};
