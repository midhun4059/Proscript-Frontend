import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

import type { RolePermissionsData } from "@/features/permissions/permissions.types";

import type { AuthUser } from "./auth.types";

export type AuthStatus =
  | "idle"
  | "booting"
  | "authenticating"
  | "authenticated"
  | "unauthenticated"
  | "error";

export type PermissionsStatus = "idle" | "loading" | "ready" | "error";

export type AuthState = {
  status: AuthStatus;
  permissionsStatus: PermissionsStatus;
  user: AuthUser | null;
  permissions: RolePermissionsData | null;
  error: string | null;
};

const initialState: AuthState = {
  status: "idle",
  permissionsStatus: "idle",
  user: null,
  permissions: null,
  error: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    startBootstrap(state) {
      state.status = "booting";
      state.error = null;
    },
    startLogin(state) {
      state.status = "authenticating";
      state.error = null;
    },
    setUser(state, action: PayloadAction<AuthUser>) {
      state.user = action.payload;
    },
    startPermissionsLoad(state) {
      state.permissionsStatus = "loading";
    },
    setPermissions(state, action: PayloadAction<RolePermissionsData>) {
      state.permissions = action.payload;
      state.permissionsStatus = "ready";
    },
    setPermissionsError(state, action: PayloadAction<string>) {
      state.permissionsStatus = "error";
      state.error = action.payload;
    },
    setAuthenticated(state) {
      state.status = "authenticated";
      state.error = null;
    },
    setUnauthenticated(state) {
      state.status = "unauthenticated";
      state.user = null;
      state.permissions = null;
      state.permissionsStatus = "idle";
      state.error = null;
    },
    setAuthError(state, action: PayloadAction<string>) {
      state.status = "error";
      state.error = action.payload;
    },
    clearSession(state) {
      state.status = "unauthenticated";
      state.user = null;
      state.permissions = null;
      state.permissionsStatus = "idle";
      state.error = null;
    },
    clearError(state) {
      state.error = null;
    },
  },
});

export const {
  startBootstrap,
  startLogin,
  setUser,
  startPermissionsLoad,
  setPermissions,
  setPermissionsError,
  setAuthenticated,
  setUnauthenticated,
  setAuthError,
  clearSession,
  clearError,
} = authSlice.actions;

export default authSlice.reducer;
