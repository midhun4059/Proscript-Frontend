import type { ManagedUser, UserRoleReference } from "./users.types";

export function getUserRole(user: ManagedUser): UserRoleReference | null {
  if (!user.roleId || typeof user.roleId === "string") {
    return null;
  }

  return user.roleId;
}

export function getUserRoleId(user: ManagedUser): string {
  if (!user.roleId) {
    return "";
  }

  return typeof user.roleId === "string" ? user.roleId : user.roleId._id;
}

export function getUserRoleName(user: ManagedUser): string {
  return getUserRole(user)?.roleName ?? "No role assigned";
}

export function matchesUserFilters(
  user: ManagedUser,
  filters: {
    search: string;
    roleId: string;
    status: "all" | "active" | "inactive";
  },
): boolean {
  const search = filters.search.trim().toLowerCase();

  const matchesSearch =
    search.length === 0 ||
    user.fullName.toLowerCase().includes(search) ||
    user.email.toLowerCase().includes(search) ||
    getUserRoleName(user).toLowerCase().includes(search);

  if (!matchesSearch) {
    return false;
  }

  if (filters.roleId !== "all" && getUserRoleId(user) !== filters.roleId) {
    return false;
  }

  if (filters.status === "active" && !user.isActive) {
    return false;
  }

  if (filters.status === "inactive" && user.isActive) {
    return false;
  }

  return true;
}
