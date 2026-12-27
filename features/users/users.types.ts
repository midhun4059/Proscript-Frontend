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

export type VerifyPasswordPayload = {
  password: string;
};

export type ChangePasswordPayload = {
  currentPassword: string;
  newPassword: string;
};

export type UsersPagination = {
  totalUsers: number;
  currentPage: number;
  totalPages: number;
  limit: number;
};

export type UsersSummary = {
  totalUsers: number;
  activeUsers: number;
  inactiveUsers: number;
};

export type UsersListResponse = {
  users: ManagedUser[];
  pagination: UsersPagination;
  summary?: UsersSummary;
};

export type UsersQuery = {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
  roleId?: string;
};
