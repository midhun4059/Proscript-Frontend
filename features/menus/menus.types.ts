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
