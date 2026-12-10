export type UserRoleReference = {
  _id: string;
  roleName: string;
};

export type ManagedUser = {
  _id: string;
  fullName: string;
  email: string;
  roleId: UserRoleReference | string | null;
  isActive: boolean;
  lastLogin?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type RoleOption = {
  _id: string;
  roleName: string;
  description?: string;
  defaultPageModuleId?:
    | string
    | {
        _id: string;
        moduleName?: string;
        moduleUrl?: string | null;
      }
    | null;
  isActive?: boolean;
  isSystem?: boolean;
};

export type CreateUserPayload = {
  fullName: string;
  email: string;
  password: string;
  roleId: string;
};

export type UpdateUserPayload = {
  fullName?: string;
  email?: string;
  roleId?: string;
};
