import axios, { type InternalAxiosRequestConfig } from "axios";
import { toast } from "sonner";

import {
  clearSession,
  setUser,
} from "@/features/auth/auth.slice";
import { tokenStore } from "@/lib/auth/token-store";
import { store } from "@/store";

import { getApiErrorMessage } from "./errors";
import { refreshSession } from "./refresh";

const baseURL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5000/api";

export const apiClient = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  const token = tokenStore.get();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

type RetryableRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
  _cacheRetry?: boolean;
};

const EMPTY_RESPONSE_MESSAGE =
  "The server returned an empty response. Please refresh the page and try again.";

function isGetRequest(config: InternalAxiosRequestConfig): boolean {
  return (config.method ?? "get").toLowerCase() === "get";
}

function hasApiEnvelope(data: unknown): boolean {
  return (
    typeof data === "object" &&
    data !== null &&
    "success" in data &&
    "data" in data
  );
}

function isEmptyResponse(data: unknown): boolean {
  return data === undefined || data === null || data === "";
}

function hasUsableApiEnvelope(data: unknown): boolean {
  if (!hasApiEnvelope(data)) {
    return false;
  }

  return !isEmptyResponse((data as { data?: unknown }).data);
}

/**
 * A browser can reuse a cached 304 response without its body (especially after
 * switching signed-in accounts in the same Chrome profile). Retry such GETs
 * once with a cache-busting parameter so the API returns a fresh envelope.
 */
function retryWithoutCache(config: RetryableRequestConfig) {
  config._cacheRetry = true;
  config.params = {
    ...(config.params ?? {}),
    _cacheBust: Date.now(),
  };

  return apiClient.request(config);
}

const AUTH_ENDPOINTS_WITHOUT_REFRESH = [
  "/auth/login",
  "/auth/refresh-token",
  "/auth/logout",
];

function shouldSkipRefresh(config: RetryableRequestConfig): boolean {
  const url = config.url ?? "";

  return AUTH_ENDPOINTS_WITHOUT_REFRESH.some((endpoint) =>
    url.includes(endpoint),
  );
}

function getEnvelopeMessage(data: unknown): string | null {
  if (typeof data !== "object" || data === null) {
    return null;
  }

  const message = (data as { message?: unknown }).message;

  return typeof message === "string" && message.trim().length > 0
    ? message
    : null;
}

/**
 * Success messages are surfaced for actions that change data. Read requests
 * would otherwise toast generic text such as "Users retrieved successfully"
 * every time a page loads.
 */
function shouldToastSuccess(config: InternalAxiosRequestConfig): boolean {
  const method = (config.method ?? "get").toLowerCase();
  const url = config.url ?? "";

  return method !== "get" && !url.includes("/auth/refresh-token");
}

apiClient.interceptors.response.use(
  (response) => {
    const config = response.config as RetryableRequestConfig;

    if (isGetRequest(config) && !hasUsableApiEnvelope(response.data)) {
      if (!config._cacheRetry) {
        return retryWithoutCache(config);
      }

      return Promise.reject(new Error(EMPTY_RESPONSE_MESSAGE));
    }

    if (shouldToastSuccess(response.config)) {
      const message = getEnvelopeMessage(response.data);

      if (message) {
        toast.success(message);
      }
    }

    return response;
  },
  async (error: unknown) => {
    if (axios.isCancel(error)) {
      return Promise.reject(error);
    }

    if (!axios.isAxiosError(error)) {
      return Promise.reject(error);
    }

    const originalRequest = error.config as RetryableRequestConfig | undefined;

    if (
      originalRequest &&
      isGetRequest(originalRequest) &&
      error.response?.status === 304 &&
      !originalRequest._cacheRetry
    ) {
      return retryWithoutCache(originalRequest);
    }

    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      shouldSkipRefresh(originalRequest)
    ) {
      toast.error(getApiErrorMessage(error));

      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      const session = await refreshSession();

      store.dispatch(setUser(session.user));
      originalRequest.headers.Authorization = `Bearer ${session.accessToken}`;

      return apiClient(originalRequest);
    } catch (refreshError) {
      tokenStore.clear();
      store.dispatch(clearSession());

      return Promise.reject(refreshError);
    }
  },
);
