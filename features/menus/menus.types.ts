export type MenuType = "primary" | "secondary";

export type MenuComponent = {
  _id?: string;
  componentName: string;
  componentKey: string;
  componentOrder: number;
};

export type ManagedMenu = {
  _id: string;
  moduleName: string;
  moduleKey: string;
  moduleUrl: string | null;
  moduleIcon: string | null;
  menuType: MenuType;
  parentModuleId: string | null;
  moduleOrder: number;
  isActive: boolean;
  components: MenuComponent[];
  createdAt?: string;
  updatedAt?: string;
};

export type MenuComponentPayload = {
  _id?: string;
  componentName: string;
  componentKey: string;
  componentOrder: number;
};

export type SaveMenuPayload = {
  moduleName: string;
  moduleKey: string;
  moduleUrl: string | null;
  moduleIcon: string | null;
  menuType: MenuType;
  parentModuleId: string | null;
  moduleOrder: number;
  components: MenuComponentPayload[];
};

export type ComponentDeletionImpact = {
  component: {
    componentId: string;
    componentName: string;
    componentKey: string;
  };
  affectedPermissionCount: number;
  affectedRoleCount: number;
  affectedRoles: {
    roleId?: string;
    roleName?: string;
    isEnabled?: boolean;
  }[];
};

export type MenusPagination = {
  totalMenus: number;
  currentPage: number;
  totalPages: number;
  limit: number;
};

export type MenusSummary = {
  totalMenus: number;
  activeMenus: number;
  inactiveMenus: number;
  primaryMenus?: number;
  secondaryMenus?: number;
};

export type MenusListResponse = {
  menus: ManagedMenu[];
  pagination: MenusPagination;
  summary?: MenusSummary;
};

export type MenusQuery = {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
  menuType?: MenuType;
};
