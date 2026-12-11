import { getApiErrorMessage, isUnauthorizedError } from "@/lib/api/errors";
import { refreshSession } from "@/lib/api/refresh";
import { tokenStore } from "@/lib/auth/token-store";
import type { RolePermissionsData } from "@/features/permissions/permissions.types";
import { getMyPermissions } from "@/features/permissions/permissions.api";
import type { AppDispatch } from "@/store";

import { loginRequest, logoutRequest } from "./auth.api";
import {
  clearSession,
  setAuthError,
  setAuthenticated,
  setPermissions,
  setPermissionsError,
  setUnauthenticated,
  setUser,
  startBootstrap,
  startLogin,
  startPermissionsLoad,
} from "./auth.slice";
import type { LoginCredentials } from "./auth.types";

export async function bootstrapAuth(dispatch: AppDispatch): Promise<void> {
  dispatch(startBootstrap());

  try {
    const session = await refreshSession();

    dispatch(setUser(session.user));
    dispatch(startPermissionsLoad());

    const permissions = await getMyPermissions();

    dispatch(setPermissions(permissions));
    dispatch(setAuthenticated());
  } catch (error) {
    tokenStore.clear();

    if (isUnauthorizedError(error)) {
      dispatch(setUnauthenticated());
      return;
    }

    dispatch(setAuthError(getApiErrorMessage(error)));
  }
}

export async function loginUser(
  dispatch: AppDispatch,
  credentials: LoginCredentials,
): Promise<RolePermissionsData> {
  dispatch(startLogin());

  try {
    const session = await loginRequest(credentials);

    tokenStore.set(session.accessToken);
    dispatch(setUser(session.user));
    dispatch(startPermissionsLoad());

    const permissions = await getMyPermissions();

    dispatch(setPermissions(permissions));
    dispatch(setAuthenticated());

    return permissions;
  } catch (error) {
    tokenStore.clear();

    if (isUnauthorizedError(error)) {
      dispatch(setUnauthenticated());
    } else {
      dispatch(setPermissionsError(getApiErrorMessage(error)));
      dispatch(setUnauthenticated());
    }

    throw error;
  }
}

export async function logoutUser(dispatch: AppDispatch): Promise<void> {
  try {
    await logoutRequest();
  } catch {
    // Local session must still be cleared if the server is unreachable.
  } finally {
    tokenStore.clear();
    dispatch(clearSession());
  }
}

/**
 * Re-fetch the current role permissions so the sidebar menu tree reflects
 * activation changes immediately, without a full page reload.
 */
export async function refreshPermissions(
  dispatch: AppDispatch,
): Promise<void> {
  try {
    const permissions = await getMyPermissions();
    dispatch(setPermissions(permissions));
  } catch {
    // Keep the current sidebar permissions if the refresh fails.
  }
}
