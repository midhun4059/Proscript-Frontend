export type AuthUserRole = {
  _id: string;
  roleName: string;
  defaultPageModuleId?: string | null;
};

export type AuthUser = {
  _id: string;
  fullName: string;
  email: string;
  roleId: AuthUserRole | string | null;
  isActive: boolean;
  lastLogin?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type AuthSessionResponse = {
  user: AuthUser;
  accessToken: string;
};

export type LoginCredentials = {
  email: string;
  password: string;
};

export function getRoleFromUser(user: AuthUser | null): AuthUserRole | null {
  if (!user || !user.roleId || typeof user.roleId === "string") {
    return null;
  }

  return user.roleId;
}

export function getRoleName(user: AuthUser | null): string {
  return getRoleFromUser(user)?.roleName ?? "Team member";
}

export function getFirstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] || fullName;
}
