import type { RootState } from "@/store";

import { getRoleFromUser, getRoleName } from "./auth.types";

export const selectAuthState = (state: RootState) => state.auth;
export const selectAuthStatus = (state: RootState) => state.auth.status;
export const selectAuthUser = (state: RootState) => state.auth.user;
export const selectAuthError = (state: RootState) => state.auth.error;
export const selectPermissions = (state: RootState) => state.auth.permissions;
export const selectPermissionsStatus = (state: RootState) =>
  state.auth.permissionsStatus;
export const selectUserRoleName = (state: RootState) =>
  getRoleName(state.auth.user);
export const selectUserRole = (state: RootState) =>
  getRoleFromUser(state.auth.user);
